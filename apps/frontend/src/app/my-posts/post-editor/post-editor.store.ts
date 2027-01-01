import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { Block, BlockType, checkForPublish } from '@blog/shared';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { errorMessages } from '../../core/error-messages';
import { PostContent, PostDetails } from '../post-summary';
import { PostsApi } from '../posts-api';
import { newBlock } from './new-block';
import { NO_ERRORS, ServerErrors, toServerErrors } from './server-errors';
import { Update } from './updates';

interface PostEditorState {
  post: PostDetails | null;
  content: PostContent;
  saved: PostContent;
  loading: boolean;
  saving: boolean;
  uploads: number;
  checked: boolean;
  conflict: string | null;
  serverErrors: ServerErrors;
}

const EMPTY: PostContent = { title: '', excerpt: '', tags: [], coverImageId: null, blocks: [] };

const initialState: PostEditorState = {
  post: null,
  content: EMPTY,
  saved: EMPTY,
  loading: false,
  saving: false,
  uploads: 0,
  checked: false,
  conflict: null,
  serverErrors: NO_ERRORS,
};

function toContent({ title, excerpt, tags, coverImageId, blocks }: PostDetails): PostContent {
  return { title, excerpt, tags, coverImageId, blocks };
}

export const PostEditorStore = signalStore(
  withState(initialState),
  withComputed(({ post, content, saved, checked, saving, uploads, conflict }) => ({
    dirty: computed(
      () => content() !== saved() && JSON.stringify(content()) !== JSON.stringify(saved()),
    ),
    uploading: computed(() => uploads() > 0),
    blocked: computed(() => saving() || uploads() > 0 || conflict() !== null),
    isDraft: computed(() => post()?.status === 'draft'),
    publishErrors: computed(() => (checked() ? checkForPublish(content()) : [])),
  })),
  withComputed(({ publishErrors, serverErrors }) => ({
    hasServerBlockErrors: computed(() => Object.keys(serverErrors().blocks).length > 0),
    fieldErrors: computed(() => {
      const result: { title?: string; blocks?: string } = {};
      for (const error of publishErrors()) {
        if ('field' in error && error.field !== 'coverImageId') result[error.field] = error.message;
      }
      return result;
    }),
    blockErrors: computed(() => {
      const result = new Map<string, string[]>(Object.entries(serverErrors().blocks));
      for (const error of publishErrors()) {
        if (!('blockId' in error)) continue;
        const messages = result.get(error.blockId) ?? [];
        if (!messages.includes(error.message)) {
          result.set(error.blockId, [...messages, error.message]);
        }
      }
      return result;
    }),
  })),
  withComputed(({ isDraft, hasServerBlockErrors, fieldErrors, blockErrors }) => ({
    notice: computed(() => {
      const { title, blocks } = fieldErrors();
      if (title) return title;
      if (!blocks && blockErrors().size === 0) return null;
      return isDraft() && !hasServerBlockErrors()
        ? 'Nacrt još nije spreman za objavu, pogledajte označene greške.'
        : 'Ispravite označene greške.';
    }),
  })),
  withMethods((store, api = inject(PostsApi)) => {
    function setBlocks(blocks: Block[]): void {
      patchState(store, { content: { ...store.content(), blocks } });
    }

    function clearServerErrors(blockId: string): void {
      const blocks = { ...store.serverErrors().blocks };
      delete blocks[blockId];
      patchState(store, { serverErrors: { ...store.serverErrors(), blocks } });
    }

    function showError(error: unknown, sent: readonly Block[]): void {
      if (error instanceof HttpErrorResponse && error.status === 409) {
        patchState(store, { conflict: errorMessages(error)[0] });
      } else {
        patchState(store, { serverErrors: toServerErrors(error, sent) });
      }
    }

    async function save(): Promise<boolean> {
      const post = store.post();
      if (!post || store.blocked()) return false;
      patchState(store, { checked: true, serverErrors: NO_ERRORS });
      const invalid = store.isDraft()
        ? store.fieldErrors().title !== undefined
        : store.publishErrors().length > 0;
      if (invalid) return false;
      if (!store.dirty()) return true;

      const content = store.content();
      patchState(store, { saving: true });
      try {
        const updated = await firstValueFrom(api.update(post.id, content, post.version));
        patchState(store, { post: updated, saved: content });
        return true;
      } catch (error) {
        showError(error, content.blocks);
        return false;
      } finally {
        patchState(store, { saving: false });
      }
    }

    return {
      save,

      async load(id: string): Promise<void> {
        patchState(store, { loading: true, serverErrors: NO_ERRORS });
        try {
          const post = await firstValueFrom(api.get(id));
          const content = toContent(post);
          patchState(store, {
            ...initialState,
            uploads: store.uploads(),
            post,
            content,
            saved: content,
          });
        } catch (error) {
          patchState(store, {
            loading: false,
            serverErrors: { blocks: {}, general: errorMessages(error) },
          });
        }
      },

      async publish(): Promise<boolean> {
        if (!(await save()) || store.publishErrors().length > 0) return false;
        const post = store.post()!;
        const sent = store.saved().blocks;
        patchState(store, { saving: true });
        try {
          const published = await firstValueFrom(api.publish(post.id, post.version));
          patchState(store, { post: { ...post, ...published } });
          return true;
        } catch (error) {
          showError(error, sent);
          return false;
        } finally {
          patchState(store, { saving: false });
        }
      },

      async unpublish(): Promise<boolean> {
        const post = store.post();
        if (!post || store.blocked()) return false;
        patchState(store, { saving: true, serverErrors: NO_ERRORS });
        try {
          const draft = await firstValueFrom(api.unpublish(post.id));
          // povlačenje ne šalje verziju, pa se ovde vidi da li je neko u međuvremenu menjao blog
          if (draft.version !== post.version + 1) {
            patchState(store, {
              conflict: 'Blog je povučen, ali je pre toga izmenjen na drugom mestu',
            });
            return false;
          }
          patchState(store, { post: { ...post, ...draft } });
          return true;
        } catch (error) {
          showError(error, []);
          return false;
        } finally {
          patchState(store, { saving: false });
        }
      },

      changeUploads(step: 1 | -1): void {
        patchState(store, { uploads: store.uploads() + step });
      },

      update(fields: Partial<Omit<PostContent, 'tags' | 'blocks'>>): void {
        patchState(store, { content: { ...store.content(), ...fields } });
      },

      addBlock(type: BlockType): void {
        setBlocks([...store.content().blocks, newBlock(type)]);
      },

      updateTags(update: Update<string[]>): void {
        const content = store.content();
        patchState(store, { content: { ...content, tags: update(content.tags) } });
      },

      updateBlock(id: string, update: Update<Block>): void {
        setBlocks(store.content().blocks.map((block) => (block.id === id ? update(block) : block)));
        clearServerErrors(id);
      },

      moveBlock(index: number, step: -1 | 1): void {
        const blocks = [...store.content().blocks];
        const [block] = blocks.splice(index, 1);
        blocks.splice(index + step, 0, block);
        setBlocks(blocks);
      },

      removeBlock(id: string): void {
        setBlocks(store.content().blocks.filter((block) => block.id !== id));
        clearServerErrors(id);
      },
    };
  }),
);
