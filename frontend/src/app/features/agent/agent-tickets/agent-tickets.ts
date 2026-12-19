import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AgentSupportTicketDetail,
  AgentSupportTicketItem,
  AgentSupportTicketMessage,
  AgentTicketPriority,
  AgentTicketStatus,
  AgentTicketsService,
  AiNextBestActionItem,
  parseNextBestActionsJson,
} from '../../../core/services/agent-tickets';
import { AuthService } from '../../../core/services/auth';

type AiBusyAction =
  | null
  | 'analyze'
  | 'summarize'
  | 'suggested-response'
  | 'sentiment'
  | 'next-best-actions';

@Component({
  selector: 'app-agent-tickets',
  imports: [CommonModule, FormsModule, DatePipe, DecimalPipe],
  templateUrl: './agent-tickets.html',
  styleUrl: './agent-tickets.scss',
})
export class AgentTickets implements OnInit {
  readonly statuses: AgentTicketStatus[] = [
    'Open',
    'In Progress',
    'Resolved',
    'Closed',
  ];
  readonly priorities: AgentTicketPriority[] = ['Low', 'Medium', 'High'];
  readonly responseTones: string[] = ['Empathetic', 'Formal', 'Concise'];

  statusFilter: AgentTicketStatus | '' = '';
  priorityFilter: AgentTicketPriority | '' = '';

  tickets: AgentSupportTicketItem[] = [];
  selectedTicket: AgentSupportTicketDetail | null = null;

  editStatus: AgentTicketStatus = 'Open';
  editPriority: AgentTicketPriority = 'Medium';
  selectedTone = 'Empathetic';
  replyText = '';

  // AI Assistant state
  aiSummary = '';
  aiSuggestedResponse = '';
  aiSentiment = '';
  aiSentimentScore: number | null = null;
  aiNextBestActions: AiNextBestActionItem[] = [];
  aiModelUsed = '';
  aiGeneratedAt: string | null = null;

  isLoadingList = false;
  isLoadingDetail = false;
  isUpdatingTicket = false;
  isAssigningTicket = false;
  isSendingReply = false;
  aiBusyAction: AiBusyAction = null;

  successMessage = '';
  errorMessage = '';
  aiErrorMessage = '';
  copiedResponse = false;

  constructor(
    private agentTicketsService: AgentTicketsService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadTickets();
  }

  get currentAgentId(): number | null {
    return this.authService.getUserId();
  }

  get hasAiOutput(): boolean {
    return Boolean(
      this.aiSummary ||
        this.aiSuggestedResponse ||
        this.aiSentiment ||
        this.aiNextBestActions.length > 0,
    );
  }

  loadTickets(keepSelection = true): void {
    this.isLoadingList = true;
    this.errorMessage = '';

    this.agentTicketsService
      .getTickets({
        status: this.statusFilter,
        priority: this.priorityFilter,
      })
      .subscribe({
        next: (items) => {
          this.tickets = items;
          this.isLoadingList = false;

          if (keepSelection && this.selectedTicket) {
            const stillPresent = items.some(
              (item) => item.ticketId === this.selectedTicket?.ticketId,
            );
            if (!stillPresent) {
              this.selectedTicket = null;
              this.resetAiState();
            }
          }

          this.cdr.detectChanges();
        },
        error: (error: unknown) => {
          this.isLoadingList = false;
          this.errorMessage = this.extractErrorMessage(
            error,
            'Failed to load support tickets.',
          );
          this.cdr.detectChanges();
        },
      });
  }

  onFilterChange(): void {
    this.loadTickets(true);
  }

  selectTicket(ticket: AgentSupportTicketItem): void {
    this.clearMessages();
    this.replyText = '';
    this.isLoadingDetail = true;
    this.resetAiState();

    this.agentTicketsService.getTicketById(ticket.ticketId).subscribe({
      next: (detail) => {
        this.selectedTicket = detail;
        this.editStatus = this.toStatus(detail.status);
        this.editPriority = this.toPriority(detail.priority);
        this.hydrateLatestAiResponse(detail);
        this.isLoadingDetail = false;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.isLoadingDetail = false;
        this.errorMessage = this.extractErrorMessage(
          error,
          'Failed to load ticket details.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  assignToMe(): void {
    const ticket = this.selectedTicket;
    const agentId = this.currentAgentId;
    if (!ticket || agentId === null || this.isAssigningTicket) {
      return;
    }

    this.clearMessages();
    this.isAssigningTicket = true;

    this.agentTicketsService.assignTicket(ticket.ticketId, agentId).subscribe({
      next: (res) => {
        this.isAssigningTicket = false;
        this.selectedTicket = {
          ...ticket,
          assignedAgentId: res.assignedAgentId,
          assignedAgentEmail: res.assignedAgentEmail,
          updatedAt: res.updatedAt,
        };
        this.tickets = this.tickets.map((item) =>
          item.ticketId === ticket.ticketId
            ? {
                ...item,
                assignedAgentId: res.assignedAgentId,
                assignedAgentEmail: res.assignedAgentEmail,
                updatedAt: res.updatedAt,
              }
            : item,
        );
        this.successMessage = res.message || 'Ticket assigned to you.';
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.isAssigningTicket = false;
        this.errorMessage = this.extractErrorMessage(
          error,
          'Failed to assign ticket.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  updateTicket(): void {
    const ticket = this.selectedTicket;
    if (!ticket || this.isUpdatingTicket) {
      return;
    }

    this.clearMessages();
    this.isUpdatingTicket = true;

    this.agentTicketsService
      .updateTicketStatus(ticket.ticketId, {
        status: this.editStatus,
        priority: this.editPriority,
      })
      .subscribe({
        next: (res) => {
          this.isUpdatingTicket = false;
          this.selectedTicket = {
            ...ticket,
            status: res.status,
            priority: res.priority,
            updatedAt: res.updatedAt,
          };
          this.tickets = this.tickets
            .map((item) =>
              item.ticketId === ticket.ticketId
                ? {
                    ...item,
                    status: res.status,
                    priority: res.priority,
                    updatedAt: res.updatedAt,
                  }
                : item,
            )
            .filter(
              (item) =>
                (!this.statusFilter || item.status === this.statusFilter) &&
                (!this.priorityFilter || item.priority === this.priorityFilter),
            );
          this.successMessage = res.message || 'Ticket updated successfully.';
          this.cdr.detectChanges();
        },
        error: (error: unknown) => {
          this.isUpdatingTicket = false;
          this.errorMessage = this.extractErrorMessage(
            error,
            'Failed to update ticket.',
          );
          this.cdr.detectChanges();
        },
      });
  }

  sendReply(): void {
    const ticket = this.selectedTicket;
    const message = this.replyText.trim();
    if (!ticket || !message || this.isSendingReply) {
      return;
    }

    this.clearMessages();
    this.isSendingReply = true;

    this.agentTicketsService
      .sendMessage(ticket.ticketId, { message })
      .subscribe({
        next: (sentMessage: AgentSupportTicketMessage) => {
          this.isSendingReply = false;
          if (this.selectedTicket?.ticketId === ticket.ticketId) {
            this.selectedTicket = {
              ...this.selectedTicket,
              messages: [...(this.selectedTicket.messages ?? []), sentMessage],
              updatedAt: sentMessage.createdAt,
            };
            this.replyText = '';
          }
          this.tickets = this.tickets.map((item) =>
            item.ticketId === ticket.ticketId
              ? { ...item, updatedAt: sentMessage.createdAt }
              : item,
          );
          this.successMessage = 'Reply sent to customer.';
          this.cdr.detectChanges();
        },
        error: (error: unknown) => {
          this.isSendingReply = false;
          this.errorMessage = this.extractErrorMessage(
            error,
            'Failed to send reply.',
          );
          this.cdr.detectChanges();
        },
      });
  }

  useSuggestedResponse(): void {
    this.replyText = this.aiSuggestedResponse;
  }

  runFullAnalysis(): void {
    const ticket = this.selectedTicket;
    if (!ticket || this.aiBusyAction !== null) {
      return;
    }

    this.aiErrorMessage = '';
    this.copiedResponse = false;
    this.aiBusyAction = 'analyze';

    this.agentTicketsService
      .analyzeTicket(ticket.ticketId, { responseTone: this.selectedTone })
      .subscribe({
        next: (result) => {
          this.aiBusyAction = null;
          this.aiSummary = result.summary;
          this.aiSuggestedResponse = result.suggestedResponse;
          this.aiSentiment = result.sentiment;
          this.aiSentimentScore = result.sentimentScore;
          this.aiNextBestActions = parseNextBestActionsJson(
            result.nextBestActionsJson,
          );
          this.aiModelUsed = result.modelUsed;
          this.aiGeneratedAt = result.generatedAt;
          this.cdr.detectChanges();
        },
        error: (error: unknown) => {
          this.aiBusyAction = null;
          this.aiErrorMessage = this.extractErrorMessage(
            error,
            'AI analysis failed. Please try again.',
          );
          this.cdr.detectChanges();
        },
      });
  }

  runSummarize(): void {
    const ticket = this.selectedTicket;
    if (!ticket || this.aiBusyAction !== null) {
      return;
    }

    this.aiErrorMessage = '';
    this.aiBusyAction = 'summarize';

    this.agentTicketsService.summarizeTicket(ticket.ticketId).subscribe({
      next: (result) => {
        this.aiBusyAction = null;
        this.aiSummary = result.summary;
        this.aiModelUsed = result.modelUsed;
        this.aiGeneratedAt = result.generatedAt;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.aiBusyAction = null;
        this.aiErrorMessage = this.extractErrorMessage(
          error,
          'Failed to generate summary.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  runSuggestResponse(): void {
    const ticket = this.selectedTicket;
    if (!ticket || this.aiBusyAction !== null) {
      return;
    }

    this.aiErrorMessage = '';
    this.copiedResponse = false;
    this.aiBusyAction = 'suggested-response';

    this.agentTicketsService
      .suggestResponse(ticket.ticketId, { responseTone: this.selectedTone })
      .subscribe({
        next: (result) => {
          this.aiBusyAction = null;
          this.aiSuggestedResponse = result.suggestedResponse;
          this.aiModelUsed = result.modelUsed;
          this.aiGeneratedAt = result.generatedAt;
          this.cdr.detectChanges();
        },
        error: (error: unknown) => {
          this.aiBusyAction = null;
          this.aiErrorMessage = this.extractErrorMessage(
            error,
            'Failed to generate suggested response.',
          );
          this.cdr.detectChanges();
        },
      });
  }

  runSentiment(): void {
    const ticket = this.selectedTicket;
    if (!ticket || this.aiBusyAction !== null) {
      return;
    }

    this.aiErrorMessage = '';
    this.aiBusyAction = 'sentiment';

    this.agentTicketsService.analyzeSentiment(ticket.ticketId).subscribe({
      next: (result) => {
        this.aiBusyAction = null;
        this.aiSentiment = result.sentiment;
        this.aiSentimentScore = result.sentimentScore;
        this.aiModelUsed = result.modelUsed;
        this.aiGeneratedAt = result.generatedAt;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.aiBusyAction = null;
        this.aiErrorMessage = this.extractErrorMessage(
          error,
          'Failed to analyze sentiment.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  runNextBestActions(): void {
    const ticket = this.selectedTicket;
    if (!ticket || this.aiBusyAction !== null) {
      return;
    }

    this.aiErrorMessage = '';
    this.aiBusyAction = 'next-best-actions';

    this.agentTicketsService.getNextBestActions(ticket.ticketId).subscribe({
      next: (result) => {
        this.aiBusyAction = null;
        this.aiNextBestActions =
          result.actions?.length > 0
            ? result.actions
            : parseNextBestActionsJson(result.nextBestActionsJson);
        this.aiModelUsed = result.modelUsed;
        this.aiGeneratedAt = result.generatedAt;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        this.aiBusyAction = null;
        this.aiErrorMessage = this.extractErrorMessage(
          error,
          'Failed to load next-best actions.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  copySuggestedResponse(): void {
    if (!this.aiSuggestedResponse || !navigator.clipboard) {
      return;
    }

    navigator.clipboard.writeText(this.aiSuggestedResponse).then(
      () => {
        this.copiedResponse = true;
        this.cdr.detectChanges();
      },
      () => {
        this.copiedResponse = false;
      },
    );
  }

  getStatusClass(status: string): string {
    return 'status-' + status.trim().toLowerCase().replace(/\s+/g, '-');
  }

  getPriorityClass(priority: string): string {
    return 'priority-' + priority.trim().toLowerCase();
  }

  getSentimentClass(sentiment: string): string {
    return 'sentiment-' + sentiment.trim().toLowerCase();
  }

  private hydrateLatestAiResponse(detail: AgentSupportTicketDetail): void {
    const latest = detail.aiResponses?.[0];
    if (!latest) {
      this.resetAiState();
      return;
    }

    this.aiSummary = latest.summary;
    this.aiSuggestedResponse = latest.suggestedResponse;
    this.aiSentiment = latest.sentiment;
    this.aiSentimentScore = latest.sentimentScore;
    this.aiNextBestActions = parseNextBestActionsJson(latest.nextBestActionsJson);
    this.aiModelUsed = latest.modelUsed;
    this.aiGeneratedAt = latest.generatedAt;
  }

  private resetAiState(): void {
    this.aiSummary = '';
    this.aiSuggestedResponse = '';
    this.aiSentiment = '';
    this.aiSentimentScore = null;
    this.aiNextBestActions = [];
    this.aiModelUsed = '';
    this.aiGeneratedAt = null;
    this.aiErrorMessage = '';
    this.copiedResponse = false;
  }

  private clearMessages(): void {
    this.successMessage = '';
    this.errorMessage = '';
    this.aiErrorMessage = '';
  }

  private toStatus(value: string): AgentTicketStatus {
    return (
      this.statuses.find((s) => s.toLowerCase() === value.toLowerCase()) ?? 'Open'
    );
  }

  private toPriority(value: string): AgentTicketPriority {
    return (
      this.priorities.find((p) => p.toLowerCase() === value.toLowerCase()) ??
      'Medium'
    );
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'Unable to connect to the server. Please try again.';
      }

      const body: unknown = error.error;
      if (
        typeof body === 'object' &&
        body !== null &&
        'message' in body &&
        typeof body.message === 'string'
      ) {
        return body.message;
      }
    }

    return fallback;
  }
}
