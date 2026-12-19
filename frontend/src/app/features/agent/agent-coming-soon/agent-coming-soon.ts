import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-agent-coming-soon',
  template: `
    <div style="max-width: 720px; margin: 24px auto; padding: 24px; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px;">
      <h1 style="margin: 0 0 8px;">{{ title }}</h1>
      <p style="margin: 0; color: #64748b;">{{ description }}</p>
    </div>
  `,
})
export class AgentComingSoon {
  private readonly data = inject(ActivatedRoute).snapshot.data;
  readonly title = (this.data['title'] as string) || 'Agent Workspace';
  readonly description =
    (this.data['description'] as string) || 'This section is being built by Member 2.';
}
