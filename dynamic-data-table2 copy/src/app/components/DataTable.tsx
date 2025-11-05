// src/components/DataTable.tsx
import React, { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TablePagination,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  FormGroup,
  FormControlLabel,
  Checkbox,
  TextField,
} from '@mui/material';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../store/store';
import { setColumns, addRows, deleteRow, RowData } from '../store/tableSlice';
import DeleteIcon from '@mui/icons-material/Delete';
import IconButton from '@mui/material/IconButton';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';

export default function DataTable() {
  const dispatch = useDispatch();
  const { rows, columns } = useSelector((state: RootState) => state.table);

  // --- Sorting ---
  const [sortColumn, setSortColumn] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const handleSort = (column: string) => {
    if (sortColumn === column) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    else {
      setSortColumn(column);
      setSortOrder('asc');
    }
  };

  const sortedRows = [...rows].sort((a, b) => {
    if (!sortColumn) return 0;
    const valA = a[sortColumn];
    const valB = b[sortColumn];
    if (typeof valA === 'string') return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
    return sortOrder === 'asc' ? (valA as number) - (valB as number) : (valB as number) - (valA as number);
  });

  // --- Search ---
  const [searchQuery, setSearchQuery] = useState('');
  const filteredRows = sortedRows.filter((row) =>
    columns.some((col) => col.visible && row[col.field]?.toString().toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // --- Pagination ---
  const [page, setPage] = useState(0);
  const rowsPerPage = 10;
  const paginatedRows = filteredRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  // --- Column Modal ---
  const [open, setOpen] = useState(false);
  const [newColumnName, setNewColumnName] = useState('');

  const handleAddColumn = () => {
    if (!newColumnName.trim()) return;
    const newField = newColumnName.toLowerCase().replace(/\s+/g, '_');
    const updatedColumns = [...columns, { field: newField, label: newColumnName, visible: true }];
    dispatch(setColumns(updatedColumns));
    localStorage.setItem('columns', JSON.stringify(updatedColumns));
    setNewColumnName('');
  };

  useEffect(() => {
    const saved = localStorage.getItem('columns');
    if (saved) dispatch(setColumns(JSON.parse(saved)));
  }, [dispatch]);

  // --- CSV Import ---
  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse<RowData>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results: Papa.ParseResult<RowData>) => {
        const newRows = results.data.map((row: RowData, idx: number) => ({ 
          ...row,
          id: `${Date.now()}_${idx}` // Using string ID to avoid conflicts
        }));
        dispatch(addRows(newRows));
      },
      error: (error: Error) => alert('CSV Parse Error: ' + error.message),
    });
  };

  // --- CSV Export ---
  const handleExportCSV = () => {
    const visibleCols = columns.filter((c) => c.visible);
    const csvData = filteredRows.map((row) => {
      const obj: Record<string, any> = {};
      visibleCols.forEach((col) => (obj[col.label] = row[col.field]));
      return obj;
    });
    saveAs(new Blob([Papa.unparse(csvData)], { type: 'text/csv;charset=utf-8;' }), 'table_export.csv');
  };

  return (
    <div>
      {/* Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        <TextField label="Search" size="small" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
        <Button variant="contained" onClick={() => setOpen(true)}>Manage Columns</Button>
        <input type="file" accept=".csv" onChange={handleImportCSV} />
        <Button variant="outlined" onClick={handleExportCSV}>Export CSV</Button>
      </div>

      {/* Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              {columns.filter((c) => c.visible).map((col) => (
                <TableCell key={col.field} onClick={() => handleSort(col.field)} style={{ cursor: 'pointer' }}>
                  {col.label} {sortColumn === col.field ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                </TableCell>
              ))}
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedRows.map((row) => (
              <TableRow key={row.id}>
                {columns.filter((c) => c.visible).map((col) => (
                  <TableCell key={col.field}>{row[col.field]}</TableCell>
                ))}
                <TableCell>
                  <IconButton 
                    onClick={() => dispatch(deleteRow(row.id))}
                    size="small"
                    color="error"
                  >
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={filteredRows.length}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          rowsPerPageOptions={[]}
        />
      </TableContainer>

      {/* Columns Modal */}
      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogTitle>Manage Columns</DialogTitle>
        <DialogContent>
          <FormGroup>
            {columns.map((col, idx) => (
              <div key={col.field} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={col.visible}
                      onChange={(e) => {
                        const newCols = [...columns];
                        newCols[idx].visible = e.target.checked;
                        dispatch(setColumns(newCols));
                        localStorage.setItem('columns', JSON.stringify(newCols));
                      }}
                    />
                  }
                  label={col.label}
                />
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => {
                    const newCols = columns.filter((_, i) => i !== idx);
                    dispatch(setColumns(newCols));
                    localStorage.setItem('columns', JSON.stringify(newCols));
                  }}
                >
                  <DeleteIcon />
                </IconButton>
              </div>
            ))}
          </FormGroup>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <TextField value={newColumnName} size="small" label="New Column" onChange={(e) => setNewColumnName(e.target.value)} />
            <Button variant="contained" onClick={handleAddColumn}>Add</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
