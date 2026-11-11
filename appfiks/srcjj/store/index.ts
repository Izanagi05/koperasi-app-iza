import { configureStore } from '@reduxjs/toolkit'
import autentikasiReducer from './slices/autentikasiSlice'
import koperasiReducer from './slices/koperasiSlice'
import inventarisReducer from './slices/inventarisSlice'
import persediaanReducer from './slices/persediaanSlice'
import akuntansiReducer from './slices/akuntansiSlice'
import shuReducer from './slices/shuSlice'
import keuanganReducer from './slices/keuanganSlice' 
import logAuditReducer from './slices/logAuditSlice'
import referensiReducer from './slices/referensiSlice'
import anggotaReducer from './slices/anggotaSlice'
import simpananReducer from './slices/simpananSlice'
import pinjamanReducer from './slices/pinjamanSlice'
import penggunaReducer from './slices/penggunaSlice'
import kontenReducer from './slices/kontenSlice'
import cmsReducer from './slices/cmsSlice'

export const store = configureStore({
  reducer: {
    autentikasi: autentikasiReducer,
    koperasi: koperasiReducer,
    aset: inventarisReducer,
    persediaan: persediaanReducer,
    akuntansi: akuntansiReducer,
    shu: shuReducer,
    keuangan: keuanganReducer,
    konten: kontenReducer,
    logAudit: logAuditReducer,
    referensi: referensiReducer,
    anggota: anggotaReducer,
    simpanan: simpananReducer,
    pinjaman: pinjamanReducer,
    pengguna: penggunaReducer,
    cms: cmsReducer,
  },
  devTools: import.meta.env.DEV,
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
