import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import cooperativeReducer from './slices/cooperativeSlice'
import inventoryReducer from './slices/inventorySlice'
import stockReducer from './slices/stockSlice'
import accountingReducer from './slices/accountingSlice'
import shuReducer from './slices/shuSlice'
import financeReducer from './slices/financeSlice'
import cmsReducer from './slices/cmsSlice'
import auditReducer from './slices/auditSlice'
import masterReducer from './slices/masterSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cooperative: cooperativeReducer,
    inventory: inventoryReducer,
    stock: stockReducer,
    accounting: accountingReducer,
    shu: shuReducer,
    finance: financeReducer,
    cms: cmsReducer,
    auditTrail: auditReducer,
    master: masterReducer,
  },
  devTools: import.meta.env.DEV,
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
