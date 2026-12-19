import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';

export type AgentTicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';
export type AgentTicketPriority = 'Low' | 'Medium' | 'High';

export interface AgentTicketFilter {
  status?: AgentTicketStatus | '';
  priority?: AgentTicketPriority | '';
  assignedAgentId?: number | null;
}

export interface AgentSupportTicketItem {
  ticketId: number;
  userId: number;
  customerEmail: string;
  customerName: string;
  applicationId: number | null;
  applicationNumber: string | null;
  assignedAgentId: number | null;
  assignedAgentEmail: string | null;
  subject: string;
  description: string;
  status: string;
  priority: string;
  createdAt: string;
  updatedAt: string | null;
}

export interface AgentTicketAiResponse {
  aiResponseId: number;
  summary: string;
  suggestedResponse: string;
  sentiment: string;
  sentimentScore: number | null;
  nextBestActionsJson: string;
  modelUsed: string;
  generatedAt: string;
}

export interface AgentSupportTicketDetail extends AgentSupportTicketItem {
  aiResponses: AgentTicketAiResponse[];
  messages?: AgentSupportTicketMessage[];
}

export interface AgentSupportTicketMessage {
  messageId: number;
  senderAgentId: number;
  senderAgentEmail: string;
  message: string;
  createdAt: string;
}

export type SendSupportTicketMessageResponse = AgentSupportTicketMessage;

export interface SendSupportTicketMessageRequest {
  message: string;
}

export interface AssignTicketResponse {
  message: string;
  ticketId: number;
  assignedAgentId: number | null;
  assignedAgentEmail: string;
  status: string;
  updatedAt: string | null;
}

export interface UpdateTicketStatusRequest {
  status?: AgentTicketStatus;
  priority?: AgentTicketPriority;
}

export interface UpdateTicketStatusResponse {
  message: string;
  ticketId: number;
  status: string;
  priority: string;
  updatedAt: string | null;
}

export interface AiOperationRequest {
  responseTone?: string | null;
}

export interface AiSummaryResult {
  summary: string;
  modelUsed: string;
  generatedAt: string;
}

export interface AiSuggestedResponseResult {
  suggestedResponse: string;
  tone: string;
  modelUsed: string;
  generatedAt: string;
}

export interface AiSentimentResult {
  sentiment: string;
  sentimentScore: number;
  modelUsed: string;
  generatedAt: string;
}

export interface AiNextBestActionItem {
  title: string;
  actionType: string;
  priority: string;
  rationale: string;
}

export interface AiNextBestActionsResult {
  actions: AiNextBestActionItem[];
  nextBestActionsJson: string;
  modelUsed: string;
  generatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class AgentTicketsService {
  private readonly apiUrl = `${environment.apiUrl}/SupportTickets`;

  constructor(private http: HttpClient) { }

  getTickets(filters?: AgentTicketFilter): Observable<AgentSupportTicketItem[]> {
    let params = new HttpParams();

    if (filters?.status) {
      params = params.set('status', filters.status);
    }

    if (filters?.priority) {
      params = params.set('priority', filters.priority);
    }

    if (
      filters?.assignedAgentId !== undefined &&
      filters?.assignedAgentId !== null
    ) {
      params = params.set('assignedAgentId', String(filters.assignedAgentId));
    }

    return this.http.get<AgentSupportTicketItem[]>(this.apiUrl, {
      params,
      withCredentials: true,
    });
  }

  getTicketById(ticketId: number): Observable<AgentSupportTicketDetail> {
    return this.http.get<AgentSupportTicketDetail>(`${this.apiUrl}/${ticketId}`, {
      withCredentials: true,
    });
  }

  assignTicket(
    ticketId: number,
    assignedAgentId: number,
  ): Observable<AssignTicketResponse> {
    return this.http.put<AssignTicketResponse>(
      `${this.apiUrl}/${ticketId}/assign`,
      { assignedAgentId },
      { withCredentials: true },
    );
  }

  updateTicketStatus(
    ticketId: number,
    request: UpdateTicketStatusRequest,
  ): Observable<UpdateTicketStatusResponse> {
    return this.http.put<UpdateTicketStatusResponse>(
      `${this.apiUrl}/${ticketId}/status`,
      request,
      { withCredentials: true },
    );
  }

  sendMessage(
    ticketId: number,
    request: SendSupportTicketMessageRequest,
  ): Observable<SendSupportTicketMessageResponse> {
    return this.http
      .get<{ requestToken: string }>(`${environment.apiUrl}/auth/csrf-token`, {
        withCredentials: true,
      })
      .pipe(
        switchMap(({ requestToken }) =>
          this.http.post<SendSupportTicketMessageResponse>(
            `${this.apiUrl}/${ticketId}/messages`,
            request,
            {
              withCredentials: true,
              headers: new HttpHeaders({ 'X-XSRF-TOKEN': requestToken }),
            },
          ),
        ),
      );
  }

  analyzeTicket(
    ticketId: number,
    request: AiOperationRequest = {},
  ): Observable<AgentTicketAiResponse> {
    return this.http.post<AgentTicketAiResponse>(
      `${this.apiUrl}/${ticketId}/ai/analyze`,
      request,
      { withCredentials: true },
    );
  }

  summarizeTicket(
    ticketId: number,
    request: AiOperationRequest = {},
  ): Observable<AiSummaryResult> {
    return this.http.post<AiSummaryResult>(
      `${this.apiUrl}/${ticketId}/ai/summarize`,
      request,
      { withCredentials: true },
    );
  }

  suggestResponse(
    ticketId: number,
    request: AiOperationRequest = {},
  ): Observable<AiSuggestedResponseResult> {
    return this.http.post<AiSuggestedResponseResult>(
      `${this.apiUrl}/${ticketId}/ai/suggested-response`,
      request,
      { withCredentials: true },
    );
  }

  analyzeSentiment(
    ticketId: number,
    request: AiOperationRequest = {},
  ): Observable<AiSentimentResult> {
    return this.http.post<AiSentimentResult>(
      `${this.apiUrl}/${ticketId}/ai/sentiment`,
      request,
      { withCredentials: true },
    );
  }

  getNextBestActions(
    ticketId: number,
    request: AiOperationRequest = {},
  ): Observable<AiNextBestActionsResult> {
    return this.http.post<AiNextBestActionsResult>(
      `${this.apiUrl}/${ticketId}/ai/next-best-actions`,
      request,
      { withCredentials: true },
    );
  }
}

export function parseNextBestActionsJson(
  json: string | null | undefined,
): AiNextBestActionItem[] {
  if (!json) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(json);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter(
        (item): item is Record<string, unknown> =>
          typeof item === 'object' && item !== null,
      )
      .map((item) => ({
        title: String(item['title'] ?? item['Title'] ?? ''),
        actionType: String(item['actionType'] ?? item['ActionType'] ?? ''),
        priority: String(item['priority'] ?? item['Priority'] ?? ''),
        rationale: String(item['rationale'] ?? item['Rationale'] ?? ''),
      }))
      .filter((item) => item.title.length > 0);
  } catch {
    return [];
  }
}
