export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export interface LogEntry {
  id: string;
  level: LogLevel;
  message: string;
  details: LogDetails;
  from?: string;
  stackTrace?: string;
  logAgentName: string;
  timestamp: number;
}
export type LogDetails = string | number | boolean | Record<string, any>;
