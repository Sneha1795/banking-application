import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type TicketPriority = 'Low' | 'Medium' | 'High';

export interface CreateSupportTicketRequest {
  userId: number;
  applicationId: number | null;
  subject: string;
  description: string;
  priority: TicketPriority;
}

export interface SupportTicketItem {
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
  messages?: SupportTicketMessage[];
}

export interface SupportTicketMessage {
  messageId: number;
  senderAgentId: number;
  senderAgentEmail: string;
  message: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class SupportTicketsService {
  private readonly apiUrl = `${environment.apiUrl}/SupportTickets`;

  constructor(private http: HttpClient) { }

  createTicket(
    request: CreateSupportTicketRequest,
  ): Observable<SupportTicketItem> {
    return this.http.post<SupportTicketItem>(this.apiUrl, request, {
      withCredentials: true,
    });
  }

  getUserTickets(userId: number): Observable<SupportTicketItem[]> {
    return this.http.get<SupportTicketItem[]>(`${this.apiUrl}/user/${userId}`, {
      withCredentials: true,
    });
  }
}
