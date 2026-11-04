import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { CmsContentBlock, CmsMedia, CmsPage, SystemSetting } from '../../types/cooperative-modules'
import { SEED_CMS_BLOCKS, SEED_CMS_MEDIA, SEED_CMS_PAGES, SEED_SETTINGS } from '../../data/seedMaster'

export interface CmsState {
  pages: CmsPage[]
  activePage: CmsPage | null
  blocks: CmsContentBlock[]
  media: CmsMedia[]
  settings: SystemSetting[]
  loading: boolean
  error: string | null
}

const initialState: CmsState = {
  pages: SEED_CMS_PAGES, activePage: null, blocks: SEED_CMS_BLOCKS, media: SEED_CMS_MEDIA, settings: SEED_SETTINGS,
  loading: false, error: null,
}

const cmsSlice = createSlice({
  name: 'cms',
  initialState,
  reducers: {
    pagesLoaded(state, action: PayloadAction<CmsPage[]>) { state.pages = action.payload; state.error = null },
    pageSaved(state, action: PayloadAction<CmsPage>) {
      const index = state.pages.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.pages.unshift(action.payload)
      else state.pages[index] = action.payload
      if (state.activePage?.id === action.payload.id) state.activePage = action.payload
    },
    activePageLoaded(state, action: PayloadAction<{ page: CmsPage; blocks: CmsContentBlock[] }>) {
      state.activePage = action.payload.page
      state.blocks = action.payload.blocks
      state.error = null
    },
    blockSaved(state, action: PayloadAction<CmsContentBlock>) {
      const index = state.blocks.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.blocks.push(action.payload)
      else state.blocks[index] = action.payload
    },
    blockRemoved(state, action: PayloadAction<string>) { state.blocks = state.blocks.filter((b) => b.id !== action.payload) },
    mediaRemoved(state, action: PayloadAction<string>) { state.media = state.media.filter((m) => m.id !== action.payload) },
    mediaLoaded(state, action: PayloadAction<CmsMedia[]>) { state.media = action.payload; state.error = null },
    mediaSaved(state, action: PayloadAction<CmsMedia>) { state.media.unshift(action.payload) },
    settingsLoaded(state, action: PayloadAction<SystemSetting[]>) { state.settings = action.payload; state.error = null },
    settingSaved(state, action: PayloadAction<SystemSetting>) {
      const index = state.settings.findIndex((item) => item.key === action.payload.key)
      if (index < 0) state.settings.unshift(action.payload)
      else state.settings[index] = action.payload
    },
    setLoading(state, action: PayloadAction<boolean>) { state.loading = action.payload },
    setError(state, action: PayloadAction<string | null>) { state.error = action.payload },
  },
})

export const cmsActions = cmsSlice.actions
export default cmsSlice.reducer
