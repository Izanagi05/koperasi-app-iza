import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type {
  MerchandiseCategory,
  MerchandiseItem,
  MerchandisePurchase,
  MerchandiseSale,
  StockMovement,
} from '../../types/cooperative-modules'
import { SEED_MERCH_CATEGORIES, SEED_MERCH_ITEMS, SEED_MOVEMENTS, SEED_PURCHASES, SEED_SALES } from '../../data/seedLedger'

export interface StockRecapRow {
  itemId: string
  itemCode: string
  itemName: string
  openingQuantity: number
  openingValue: number
  quantityIn: number
  valueIn: number
  quantityOut: number
  valueOut: number
  closingQuantity: number
  unitCost: number
  closingValue: number
}

export interface StockState {
  categories: MerchandiseCategory[]
  items: MerchandiseItem[]
  purchases: MerchandisePurchase[]
  sales: MerchandiseSale[]
  movements: StockMovement[]
  monthlyRecap: StockRecapRow[]
  loading: boolean
  error: string | null
}

const initialState: StockState = {
  categories: SEED_MERCH_CATEGORIES, items: SEED_MERCH_ITEMS, purchases: SEED_PURCHASES, sales: SEED_SALES,
  movements: SEED_MOVEMENTS, monthlyRecap: [], loading: false, error: null,
}

const stockSlice = createSlice({
  name: 'stock',
  initialState,
  reducers: {
    categoriesLoaded(state, action: PayloadAction<MerchandiseCategory[]>) { state.categories = action.payload; state.error = null },
    categorySaved(state, action: PayloadAction<MerchandiseCategory>) {
      const index = state.categories.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.categories.unshift(action.payload)
      else state.categories[index] = action.payload
    },
    movementsAdded(state, action: PayloadAction<StockMovement[]>) { state.movements.unshift(...action.payload) },
    itemsLoaded(state, action: PayloadAction<MerchandiseItem[]>) { state.items = action.payload; state.error = null },
    itemSaved(state, action: PayloadAction<MerchandiseItem>) {
      const index = state.items.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.items.unshift(action.payload)
      else state.items[index] = action.payload
    },
    purchasesLoaded(state, action: PayloadAction<MerchandisePurchase[]>) { state.purchases = action.payload; state.error = null },
    purchaseSaved(state, action: PayloadAction<MerchandisePurchase>) {
      const index = state.purchases.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.purchases.unshift(action.payload)
      else state.purchases[index] = action.payload
    },
    salesLoaded(state, action: PayloadAction<MerchandiseSale[]>) { state.sales = action.payload; state.error = null },
    saleSaved(state, action: PayloadAction<MerchandiseSale>) {
      const index = state.sales.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.sales.unshift(action.payload)
      else state.sales[index] = action.payload
    },
    movementsLoaded(state, action: PayloadAction<StockMovement[]>) { state.movements = action.payload; state.error = null },
    monthlyRecapLoaded(state, action: PayloadAction<StockRecapRow[]>) { state.monthlyRecap = action.payload; state.error = null },
    setLoading(state, action: PayloadAction<boolean>) { state.loading = action.payload },
    setError(state, action: PayloadAction<string | null>) { state.error = action.payload },
  },
})

export const stockActions = stockSlice.actions
export default stockSlice.reducer
