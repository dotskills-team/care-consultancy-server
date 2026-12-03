export interface IDownload {
  title: string;
  description: string;
  // The three file fields are set by the server from the upload, never by the client
  fileUrl: string;
  fileType: string; // upper-case extension, e.g. "PDF"
  fileSize: number; // bytes
  order: number; // ascending in public lists
  isPublished: boolean;
  isDeleted: boolean;
}
