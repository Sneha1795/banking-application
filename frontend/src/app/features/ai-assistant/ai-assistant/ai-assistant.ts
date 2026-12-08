
import {
  Component,
  ChangeDetectorRef,
  ElementRef,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';

interface ChatMessage {
  id: number;
  text: string;
  sender: 'user' | 'ai';
  time: string;
}

@Component({
  selector: 'app-ai-assistant',
  imports: [FormsModule],
  templateUrl: './ai-assistant.html',
  styleUrl: './ai-assistant.scss',
})
export class AiAssistant {
  private responseTimer?: ReturnType<typeof setTimeout>;
  @ViewChild('chatBody') chatBody!: ElementRef;

  constructor(private cdr: ChangeDetectorRef) {}

  userMessage = '';
  isTyping = false;

  messages: ChatMessage[] = [];

  suggestedQuestions = [
    'How do I apply for a personal loan?',
    'What documents are required for KYC?',
    'How can I track my application?',
    'Tell me about your savings account.',
  ];

  sendMessage(text?: string): void {
    const message = (text ?? this.userMessage).trim();

    if (!message || this.isTyping) {
      return;
    }

    this.messages.push({
      id: Date.now(),
      text: message,
      sender: 'user',
      time: this.getCurrentTime(),
    });

    this.userMessage = '';
    this.isTyping = true;

    this.cdr.detectChanges();
    this.scrollToBottom();

    this.responseTimer = setTimeout(() => {
    this.messages.push({
      id: Date.now(),
      text: this.getMockResponse(message),
      sender: 'ai',
      time: this.getCurrentTime(),
    });

    this.isTyping = false;

    this.cdr.detectChanges();
    this.scrollToBottom();
  }, 800);
}

  newChat(): void {
  if (this.responseTimer) {
    clearTimeout(this.responseTimer);
    this.responseTimer = undefined;
  }

  this.messages = [];
  this.userMessage = '';
  this.isTyping = false;

  this.cdr.detectChanges();
}

  getMockResponse(message: string): string {
    const query = message.toLowerCase();

    if (query.includes('loan')) {
      return 'You can explore our Personal Loan product in the Products section. There you can review its features and start an application.';
    }

    if (query.includes('kyc') || query.includes('document')) {
      return 'You can submit your KYC documents through the KYC Documents section. We currently accept Aadhaar Card, PAN Card, Passport and Driving Licence.';
    }

    if (query.includes('track') || query.includes('application status')) {
      return 'You can check your application progress in the Track Applications section of your dashboard.';
    }

    if (query.includes('saving') || query.includes('account')) {
      return 'You can explore our Savings Account in the Products section to learn about its features.';
    }

    return 'Thanks for reaching out! I can help you with banking products, KYC documents, applications and general banking queries. Could you provide a little more detail?';
  }

  getCurrentTime(): string {
    return new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  scrollToBottom(): void {
    setTimeout(() => {
      if (this.chatBody) {
        this.chatBody.nativeElement.scrollTop =
          this.chatBody.nativeElement.scrollHeight;
      }
    }, 0);
  }
}
