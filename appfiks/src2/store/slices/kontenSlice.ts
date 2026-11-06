import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { CmsContentBlock, CmsMedia, CmsPage, SystemSetting } from '../../types/cooperative-modules'
import { cmsApi } from '../../services/api/cmsApi'

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Terjadi kesalahan saat mengambil data konten.'
}

export const fetchCmsPages = createAsyncThunk<
  CmsPage[],
  void,
  { rejectValue: string }
>('konten/fetchPages', async (_, { rejectWithValue }) => {
  try {
    return await cmsApi.pages()
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error))
  }
})

export const fetchCmsMedia = createAsyncThunk<
  CmsMedia[],
  void,
  { rejectValue: string }
>('konten/fetchMedia', async (_, { rejectWithValue }) => {
  try {
    return await cmsApi.media()
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error))
  }
})

export const fetchCmsSettings = createAsyncThunk<
  SystemSetting[],
  void,
  { rejectValue: string }
>('konten/fetchSettings', async (_, { rejectWithValue }) => {
  try {
    return await cmsApi.settings()
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error))
  }
})

export const fetchCmsPageBySlug = createAsyncThunk<
  CmsPage & { blocks: CmsContentBlock[] },
  string,
  { rejectValue: string }
>('konten/fetchPageBySlug', async (slug, { rejectWithValue }) => {
  try {
    return await cmsApi.getPage(slug)
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error))
  }
})

export const createCmsPage = createAsyncThunk<
  CmsPage,
  Pick<CmsPage, 'slug' | 'title'>,
  { rejectValue: string }
>('konten/createPage', async (data, { rejectWithValue }) => {
  try {
    return await cmsApi.createPage(data)
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error))
  }
})

export const updateCmsPage = createAsyncThunk<
  CmsPage,
  { id: string; data: Partial<Pick<CmsPage, 'slug' | 'title' | 'status'>> },
  { rejectValue: string }
>('konten/updatePage', async ({ id, data }, { rejectWithValue }) => {
  try {
    return await cmsApi.updatePage(id, data)
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error))
  }
})

export const publishCmsPage = createAsyncThunk<
  CmsPage,
  string,
  { rejectValue: string }
>('konten/publishPage', async (id, { rejectWithValue }) => {
  try {
    return await cmsApi.publishPage(id)
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error))
  }
})

export const saveCmsBlock = createAsyncThunk<
  CmsContentBlock,
  Omit<CmsContentBlock, 'id' | 'updatedAt'> & { id?: string },
  { rejectValue: string }
>('konten/saveBlock', async (data, { rejectWithValue }) => {
  try {
    return await cmsApi.saveBlock(data)
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error))
  }
})

export const deleteCmsBlock = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('konten/deleteBlock', async (id, { rejectWithValue }) => {
  try {
    await cmsApi.deleteBlock(id)
    return id
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error))
  }
})

export const uploadCmsMedia = createAsyncThunk<
  CmsMedia,
  FormData,
  { rejectValue: string }
>('konten/uploadMedia', async (data, { rejectWithValue }) => {
  try {
    return await cmsApi.uploadMedia(data)
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error))
  }
})

export const deleteCmsMedia = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('konten/deleteMedia', async (id, { rejectWithValue }) => {
  try {
    await cmsApi.deleteMedia(id)
    return id
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error))
  }
})

export const updateCmsSetting = createAsyncThunk<
  SystemSetting,
  { key: string; value: unknown },
  { rejectValue: string }
>('konten/updateSetting', async ({ key, value }, { rejectWithValue }) => {
  try {
    return await cmsApi.updateSetting(key, value)
  } catch (error: unknown) {
    return rejectWithValue(getErrorMessage(error))
  }
})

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
  pages: [], activePage: null, blocks: [], media: [], settings: [],
  loading: false, error: null,
}

const kontenSlice = createSlice({
  name: 'konten',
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
  extraReducers: (builder) => {
    builder
      .addCase(fetchCmsPages.pending, (state) => { state.loading = true; state.error = null })
      .addCase(fetchCmsPages.fulfilled, (state, action) => { state.pages = action.payload; state.loading = false })
      .addCase(fetchCmsPages.rejected, (state, action) => { state.loading = false; state.error = action.payload ?? action.error.message ?? 'Gagal mengambil halaman konten.' })
      .addCase(fetchCmsMedia.fulfilled, (state, action) => { state.media = action.payload })
      .addCase(fetchCmsMedia.rejected, (state, action) => { state.error = action.payload ?? action.error.message ?? 'Gagal mengambil media.' })
      .addCase(fetchCmsSettings.fulfilled, (state, action) => { state.settings = action.payload })
      .addCase(fetchCmsSettings.rejected, (state, action) => { state.error = action.payload ?? action.error.message ?? 'Gagal mengambil pengaturan.' })
      .addCase(fetchCmsPageBySlug.fulfilled, (state, action) => {
        state.activePage = action.payload
        state.blocks = action.payload.blocks
      })
      .addCase(createCmsPage.fulfilled, (state, action) => {
        state.pages.unshift(action.payload)
      })
      .addCase(updateCmsPage.fulfilled, (state, action) => {
        const index = state.pages.findIndex((page) => page.id === action.payload.id)
        if (index !== -1) state.pages[index] = action.payload
        if (state.activePage?.id === action.payload.id) state.activePage = action.payload
      })
      .addCase(publishCmsPage.fulfilled, (state, action) => {
        const index = state.pages.findIndex((page) => page.id === action.payload.id)
        if (index !== -1) state.pages[index] = action.payload
        if (state.activePage?.id === action.payload.id) state.activePage = action.payload
      })
      .addCase(saveCmsBlock.fulfilled, (state, action) => {
        const index = state.blocks.findIndex((block) => block.id === action.payload.id)
        if (index === -1) state.blocks.push(action.payload)
        else state.blocks[index] = action.payload
      })
      .addCase(deleteCmsBlock.fulfilled, (state, action) => {
        state.blocks = state.blocks.filter((block) => block.id !== action.payload)
      })
      .addCase(uploadCmsMedia.fulfilled, (state, action) => {
        state.media.unshift(action.payload)
      })
      .addCase(deleteCmsMedia.fulfilled, (state, action) => {
        state.media = state.media.filter((media) => media.id !== action.payload)
      })
      .addCase(updateCmsSetting.fulfilled, (state, action) => {
        const index = state.settings.findIndex((setting) => setting.key === action.payload.key)
        if (index === -1) state.settings.unshift(action.payload)
        else state.settings[index] = action.payload
      })
  },
})

export const kontenActions = kontenSlice.actions
export default kontenSlice.reducer
