import { type LogDetails, type LogEntry, LogLevel } from './typing';

declare const console: { log: (...args: any[]) => void };

interface LoggerOptions {
  fromPath?: string[];
  fromString?: string;
}

export default class Logger {
  public static readonly instance = new Logger('global');
  public static level: LogLevel = LogLevel.DEBUG;
  protected readonly name: string;
  protected readonly fromPath: string[];
  private readonly from: string;

  protected constructor(name: string, options?: LoggerOptions) {
    this.name = name;
    this.fromPath = options?.fromPath ?? [];

    if (options?.fromString) {
      this.from = options.fromString;
    } else if (this.fromPath.length) {
      this.from = [...this.fromPath, this.name].join(' -> ');
    } else {
      this.from = this.name;
    }
  }

  static create(name: string): Logger {
    return new Logger(name);
  }

  child(name: string): Logger {
    const parentFrom = this.getFromString();
    const childFrom = `${parentFrom} -> ${name}`;

    return new Logger(name, {
      fromPath: [], // muốn giữ field thì để rỗng cũng được
      fromString: childFrom,
    });
  }

  protected getFromString(): string {
    return this.from;
  }

  protected generateId() {
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  protected buildEntry(
    level: LogLevel,
    message: string,
    details: LogDetails,
    stackTrace?: string
  ): LogEntry {
    const from = this.getFromString();
    const timestamp = Date.now();
    const entry: LogEntry = {
      id: this.generateId(),
      level,
      message,
      details,
      from,
      timestamp,
      logAgentName: this.name,
    };

    if (level === LogLevel.ERROR) {
      entry.stackTrace =
        stackTrace || new Error(message).stack || 'No stack trace available';
    } else if (stackTrace) {
      entry.stackTrace = stackTrace; // optional
    }

    return entry;
  }

  protected extractStackTrace(error: unknown): string | undefined {
    if (!error) return;
    if (error instanceof Error) {
      return error.stack || error.message;
    }
    if (typeof error === 'string') {
      return error;
    }
    try {
      return JSON.stringify(error);
    } catch {
      return 'Unable to stringify error';
    }
  }

  protected normalizeDetails(details: LogDetails): string {
    if (details == null) return '';

    if (typeof details === 'string') return details;
    if (typeof details === 'number') return String(details);
    if (typeof details === 'boolean') return details ? 'true' : 'false';

    // object → stringify đẹp
    try {
      return JSON.stringify(details, null, 2);
    } catch {
      return '[Unserializable Object]';
    }
  }

  protected output(entry: LogEntry): void {
    if (entry.level < Logger.level) return;

    const normalizedDetails = this.normalizeDetails(entry.details);
    console.log(
      `[${LogLevel[entry.level].toUpperCase()}]`,
      entry.from ? `[${entry.from}]` : '',
      entry.message,
      `\n${normalizedDetails}`,
      entry.stackTrace ? `\n${entry.stackTrace}` : ''
    );
  }

  // ---------- PUBLIC API ----------

  debug(message: string, details: LogDetails = {}): void {
    const entry = this.buildEntry(LogLevel.DEBUG, message, details);
    this.output(entry);
  }

  info(message: string, details: LogDetails = {}): void {
    const entry = this.buildEntry(LogLevel.INFO, message, details);
    this.output(entry);
  }

  warn(message: string, details: LogDetails = {}): void {
    const entry = this.buildEntry(LogLevel.WARN, message, details);
    this.output(entry);
  }

  /**
   * logger.error(error, message?, details?)
   */
  error(
    err: Error | string | unknown,
    message?: string,
    details?: LogDetails
  ): void {
    // 1) Extract message
    let finalMessage: string;
    if (err instanceof Error) {
      finalMessage = err.message;
    } else if (typeof err === 'string') {
      finalMessage = err;
    } else {
      finalMessage = 'Unknown error';
    }

    // 2) Nếu dev truyền message => override
    if (message) {
      finalMessage = message;
    }

    // 3) Normalize details
    let finalDetails: LogDetails = '';
    if (details !== undefined) {
      finalDetails = details;
    }

    // 4) Extract stack
    const stackTrace = this.extractStackTrace(err);

    // 5) Build entry
    const entry = this.buildEntry(
      LogLevel.ERROR,
      finalMessage,
      finalDetails,
      stackTrace
    );

    // 6) Output
    this.output(entry);
  }
}
