import { CanDeactivateFn } from '@angular/router';
import type { PostEditor } from './post-editor/post-editor';

export const unsavedChangesGuard: CanDeactivateFn<PostEditor> = (editor) => editor.canLeave();
