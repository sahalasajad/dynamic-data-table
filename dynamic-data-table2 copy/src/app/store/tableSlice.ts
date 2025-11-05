// src/store/tableSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface RowData {
  id: string | number;
  name?: string;
  email?: string;
  age?: number;
  role?: string;
  [key: string]: any; // dynamic columns
}

export interface Column {
  field: string;
  label: string;
  visible: boolean;
}

interface TableState {
  rows: RowData[];
  columns: Column[];
}

const initialState: TableState = {
  rows: [
    { id: 1, name: 'Alice', email: 'alice@example.com', age: 25, role: 'Admin' },
    { id: 2, name: 'Bob', email: 'bob@example.com', age: 30, role: 'User' },
  ],
  columns: [
    { field: 'name', label: 'Name', visible: true },
    { field: 'email', label: 'Email', visible: true },
    { field: 'age', label: 'Age', visible: true },
    { field: 'role', label: 'Role', visible: true },
  ],
};

const tableSlice = createSlice({
  name: 'table',
  initialState,
  reducers: {
    addRows: (state, action: PayloadAction<RowData[]>) => {
      state.rows.push(...action.payload);
    },
    updateRow: (state, action: PayloadAction<RowData>) => {
      const index = state.rows.findIndex((r) => r.id === action.payload.id);
      if (index !== -1) state.rows[index] = action.payload;
    },
    deleteRow: (state, action: PayloadAction<string | number>) => {
      state.rows = state.rows.filter((r) => r.id !== action.payload);
    },
    setColumns: (state, action: PayloadAction<Column[]>) => {
      state.columns = action.payload;
    },
  },
});

export const { addRows, updateRow, deleteRow, setColumns } = tableSlice.actions;
export default tableSlice.reducer;
