import { HttpErrorResponse } from '@angular/common/http';
import { Block, PublishError } from '@blog/shared';
import { errorMessages } from '../../core/error-messages';

export interface ServerErrors {
  blocks: Record<string, string[]>;
  general: string[];
}

export const NO_ERRORS: ServerErrors = { blocks: {}, general: [] };

function locate(message: string, sent: readonly Block[]): { blockId?: string; message: string } {
  const match = /^blocks\.(\d+): (.+)$/.exec(message);
  return match ? { blockId: sent[Number(match[1])]?.id, message: match[2] } : { message };
}

export function toServerErrors(error: unknown, sent: readonly Block[]): ServerErrors {
  const body = error instanceof HttpErrorResponse ? error.error : null;
  const located: { blockId?: string; message: string }[] = Array.isArray(body?.errors)
    ? (body.errors as PublishError[])
    : errorMessages(error).map((message) => locate(message, sent));

  const result: ServerErrors = { blocks: {}, general: [] };
  for (const { blockId, message } of located) {
    if (blockId) (result.blocks[blockId] ??= []).push(message);
    else result.general.push(message);
  }
  return result;
}
