export interface ResumeTemplate {
  id: string;
  code: string;
  name: string;
  description: string | null;
  thumbnailUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeTemplateDetail extends ResumeTemplate {
  htmlTemplate: string;
  cssTemplate: string;
}

export interface CreateTemplateDto {
  code: string;
  name: string;
  description?: string;
  htmlTemplate: string;
  cssTemplate: string;
  thumbnailUrl?: string;
  isActive?: boolean;
  sortOrder?: number;
}

export interface UpdateTemplateDto {
  name?: string;
  description?: string;
  htmlTemplate?: string;
  cssTemplate?: string;
  thumbnailUrl?: string;
  isActive?: boolean;
  sortOrder?: number;
}
