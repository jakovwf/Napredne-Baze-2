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
  checked: false,
  conflict: null,
  serverErrors: NO_ERRORS,
};

function toContent({ title, excerpt, tags, coverImageId, blocks }: PostDetails): PostContent {
  return { title, excerpt, tags, coverImageId, blocks };
}

export const PostEditorStore = signalStore(
  withState(initialState),
  withComputed(({ post, content, saved, checked }) => ({
    dirty: computed(
      () => content() !== saved() && JSON.stringify(content()) !== JSON.stringify(saved()),
    ),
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
  withMethods((store, api = inject(PostsApi)) => {
    function setBlocks(blocks: Block[]): void {
      patchState(store, { content: { ...store.content(), blocks } });
    }

    function clearServerErrors(blockId: string): void {
      const blocks = { ...store.serverErrors().blocks };
      delete blocks[blockId];
      patchState(store, { serverErrors: { ...store.serverErrors(), blocks } });
    }

    return {
      async load(id: string): Promise<void> {
        patchState(store, { loading: true, serverErrors: NO_ERRORS });
        try {
          const post = await firstValueFrom(api.get(id));
          const content = toContent(post);
          patchState(store, { ...initialState, post, content, saved: content });
        } catch (error) {
          patchState(store, {
            loading: false,
            serverErrors: { blocks: {}, general: errorMessages(error) },
          });
        }
      },

      async save(): Promise<void> {
        const post = store.post();
        if (!post || store.saving()) return;
        patchState(store, { checked: true, serverErrors: NO_ERRORS });
        const blocked = store.isDraft()
          ? store.fieldErrors().title !== undefined
          : store.publishErrors().length > 0;
        if (blocked) return;

        const content = store.content();
        patchState(store, { saving: true });
        try {
          const updated = await firstValueFrom(api.update(post.id, content, post.version));
          patchState(store, { post: updated, saved: content });
        } catch (error) {
          if (error instanceof HttpErrorResponse && error.status === 409) {
            patchState(store, { conflict: errorMessages(error)[0] });
          } else {
            patchState(store, { serverErrors: toServerErrors(error, content.blocks) });
          }
        } finally {
          patchState(store, { saving: false });
        }
      },

      update(fields: Partial<Pick<PostContent, 'title' | 'excerpt'>>): void {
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
