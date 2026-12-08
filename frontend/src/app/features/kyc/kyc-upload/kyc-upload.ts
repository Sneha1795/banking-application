import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface KycDocument {
  type: string;
  fileName: string;
  status: 'Pending' | 'Selected';
}

@Component({
  selector: 'app-kyc-upload',
  imports: [FormsModule],
  templateUrl: './kyc-upload.html',
  styleUrl: './kyc-upload.scss',
})
export class KycUpload {
  documentTypes = [
    'Aadhaar Card',
    'PAN Card',
    'Passport',
    'Driving Licence',
  ];

  selectedType = '';
  documents: KycDocument[] = [];

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file || !this.selectedType) {
      return;
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    const maxSize = 5 * 1024 * 1024;

    if (!allowedTypes.includes(file.type)) {
      alert('Only PDF, JPG and PNG files are allowed.');
      input.value = '';
      return;
    }

    if (file.size > maxSize) {
      alert('File size must not exceed 5 MB.');
      input.value = '';
      return;
    }

    const existingIndex = this.documents.findIndex(
      (doc) => doc.type === this.selectedType
    );

    const newDocument: KycDocument = {
      type: this.selectedType,
      fileName: file.name,
      status: 'Selected',
    };

    if (existingIndex >= 0) {
      this.documents[existingIndex] = newDocument;
    } else {
      this.documents.push(newDocument);
    }

    this.documents = [...this.documents];
    input.value = '';
  }
}