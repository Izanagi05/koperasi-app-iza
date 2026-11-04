import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AssetDepreciation, FixedAsset } from '../../types/cooperative-modules'
import type { InventoryItem } from '../../types/cooperative-reports'
import { SEED_ASSETS, SEED_DEPRECIATIONS } from '../../data/seedLedger'

export interface InventoryState {
  assets: FixedAsset[]
  depreciations: AssetDepreciation[]
  registerRows: InventoryItem[]
  loading: boolean
  error: string | null
}

const initialState: InventoryState = {
  assets: SEED_ASSETS,
  depreciations: SEED_DEPRECIATIONS,
  registerRows: [],
  loading: false,
  error: null,
}

const inventorySlice = createSlice({
  name: 'inventory',
  initialState,
  reducers: {
    assetsLoaded(state, action: PayloadAction<FixedAsset[]>) { state.assets = action.payload; state.error = null },
    assetSaved(state, action: PayloadAction<FixedAsset>) {
      const index = state.assets.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.assets.unshift(action.payload)
      else state.assets[index] = action.payload
    },
    depreciationsLoaded(state, action: PayloadAction<AssetDepreciation[]>) { state.depreciations = action.payload; state.error = null },
    depreciationSaved(state, action: PayloadAction<AssetDepreciation>) {
      const index = state.depreciations.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.depreciations.unshift(action.payload)
      else state.depreciations[index] = action.payload
    },
    registerReportLoaded(state, action: PayloadAction<InventoryItem[]>) { state.registerRows = action.payload; state.error = null },
    setLoading(state, action: PayloadAction<boolean>) { state.loading = action.payload },
    setError(state, action: PayloadAction<string | null>) { state.error = action.payload },
  },
})

export const inventoryActions = inventorySlice.actions
export default inventorySlice.reducer
