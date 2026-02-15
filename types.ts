
export interface PDFPage {
  imageUrl: string;
  pageNumber: number;
}

export interface BookMetadata {
  title: string;
  summary: string;
  totalPages: number;
  author?: string;
}

export interface AppState {
  isProcessing: boolean;
  pages: PDFPage[];
  metadata: BookMetadata | null;
  error: string | null;
}
