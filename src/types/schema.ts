export type ColumnSchema = {
  name: string;
  type: string;
  default?: string;
  description?: string;
  primaryKey?: boolean;
  references?: {
    table: string;
    column: string;
  };
  conditionalReferences?: {
    discriminator: string;
    mapping: Record<string, { table: string; column: string }>;
  };
};

export type IndexSchema = {
  name: string;
  columns: string[];
  unique: boolean;
};

export type EnrichmentEntry = {
  timestamp: string;
  author: string;
  comment: string;
  duration: string;
  decisionLink?: string;
};

export type TableSchema = {
  name: string;
  description?: string;
  columns: ColumnSchema[];
  indexes?: IndexSchema[];
  enrichmentHistory?: EnrichmentEntry[];
};
