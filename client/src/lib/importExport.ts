import * as XLSX from 'xlsx';

// Define product import row type for type safety
export interface ProductImportRow {
  name: string;
  sku: string;
  barcode?: string;
  category?: string;
  unit?: string;
  price_mrp?: number;
  price_sell?: number;
  avg_cost?: number;
  stock_qty?: number;
  reorder_level?: number;
  supplier_name?: string;
}

// Product import template headers as specified in the ERP doc
export const PRODUCT_TEMPLATE_HEADERS = [
  'name',
  'sku', 
  'barcode',
  'category',
  'unit',
  'price_mrp',
  'price_sell',
  'avg_cost',
  'stock_qty',
  'reorder_level',
  'supplier_name'
] as const;

// Customer import template headers
export const CUSTOMER_TEMPLATE_HEADERS = [
  'name',
  'phone',
  'email', 
  'gstin',
  'address',
  'opening_balance',
  'credit_limit'
] as const;

// Supplier import template headers
export const SUPPLIER_TEMPLATE_HEADERS = [
  'name',
  'phone',
  'email',
  'gstin', 
  'address',
  'opening_balance'
] as const;

export interface ImportResult {
  success: boolean;
  data?: ProductImportRow[];
  errors?: string[];
  validRows?: number;
  totalRows?: number;
}

export interface ExportResult {
  success: boolean;
  blob?: Blob;
  fileName?: string;
  error?: string;
}

/**
 * Generate Excel template for product import
 */
export function generateProductTemplate(): ExportResult {
  try {
    const worksheet = XLSX.utils.aoa_to_sheet([
      PRODUCT_TEMPLATE_HEADERS as unknown as string[],
      // Sample row for guidance
      [
        'Sample Product',
        'SKU001', 
        '1234567890',
        'Electronics',
        'pcs',
        '1000.00',
        '850.00',
        '700.00',
        '50',
        '10',
        'ABC Suppliers'
      ]
    ]);

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Products');
    
    const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    return {
      success: true,
      blob,
      fileName: 'product_import_template.xlsx'
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      error: `Failed to generate template: ${msg}`
    };
  }
}

/**
 * Generate Excel template for customer import
 */
export function generateCustomerTemplate(): ExportResult {
  try {
    const worksheet = XLSX.utils.aoa_to_sheet([
      CUSTOMER_TEMPLATE_HEADERS as unknown as string[],
      // Sample row for guidance
      [
        'John Doe',
        '9876543210',
        'john@example.com',
        '22ABCDE1234F1Z5',
        '123 Main St, City, State',
        '5000.00',
        '50000.00'
      ]
    ]);

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Customers');
    
    const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    return {
      success: true,
      blob,
      fileName: 'customer_import_template.xlsx'
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      error: `Failed to generate template: ${msg}`
    };
  }
}

/**
 * Generate Excel template for supplier import
 */
export function generateSupplierTemplate(): ExportResult {
  try {
    const worksheet = XLSX.utils.aoa_to_sheet([
      SUPPLIER_TEMPLATE_HEADERS as unknown as string[],
      // Sample row for guidance
      [
        'ABC Suppliers',
        '9876543210',
        'contact@abcsuppliers.com',
        '22ABCDE1234F1Z5',
        '456 Business Park, City, State',
        '25000.00'
      ]
    ]);

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Suppliers');
    
    const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    return {
      success: true,
      blob,
      fileName: 'supplier_import_template.xlsx'
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      error: `Failed to generate template: ${msg}`
    };
  }
}

/**
 * Parse uploaded Excel file for product import
 */
export function parseProductFile(file: File): Promise<ImportResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const result = e.target?.result;
        if (!result) {
          resolve({ success: false, errors: ['Empty file'] });
          return;
        }
        
        const data = new Uint8Array(result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as (string | number | boolean | Date | null)[][];
        
        if (jsonData.length < 2) {
          resolve({
            success: false,
            errors: ['File must contain at least a header row and one data row']
          });
          return;
        }
        
        const headers = (jsonData[0] ?? []).map(h => String(h)) as string[];
        const rows = jsonData.slice(1) as (string | number | boolean | Date | null)[][];
        
        // Validate headers
        const requiredHeaders = ['name', 'sku']; // Only mandatory headers
        const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));
        if (missingHeaders.length > 0) {
          resolve({
            success: false,
            errors: [`Missing required headers: ${missingHeaders.join(', ')}`]
          });
          return;
        }
        
        // Parse and validate rows
        const validRows: ProductImportRow[] = [];
        const errors: string[] = [];
        
        rows.forEach((row, index) => {
          const rowData: Partial<ProductImportRow> = {};
          const rowNumber = index + 2; // Excel row number (1-based + header)
          
          headers.forEach((header: string, colIndex: number) => {
            const value = row[colIndex] ?? '';
            rowData[header as keyof ProductImportRow] = value as any;
          });
          
          // Validate mandatory fields
          if (!rowData.name || !rowData.sku) {
            errors.push(`Row ${rowNumber}: Name and SKU are mandatory`);
            return;
          }
          
          // Validate and convert numeric fields
          const numericFields: (keyof Pick<ProductImportRow, 'price_mrp' | 'price_sell' | 'avg_cost' | 'stock_qty' | 'reorder_level'>)[] = [
            'price_mrp', 'price_sell', 'avg_cost', 'stock_qty', 'reorder_level'
          ];
          
          for (const field of numericFields) {
            const value = rowData[field];
            if (value !== undefined && String(value) !== '') {
              const numValue = typeof value === 'number' ? value : Number(value);
              if (Number.isNaN(numValue)) {
                errors.push(`Row ${rowNumber}: ${String(field)} must be a valid number`);
                return;
              }
              (rowData[field] as any) = numValue;
            }
          }
          
          validRows.push(rowData as ProductImportRow);
        });
        
        resolve({
          success: errors.length === 0,
          data: validRows,
          errors: errors.length > 0 ? errors : undefined,
          validRows: validRows.length,
          totalRows: rows.length
        });
        
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        resolve({
          success: false,
          errors: [`Failed to parse Excel file: ${msg}`]
        });
      }
    };
    
    reader.onerror = () => {
      const msg = reader.error?.message ?? 'Failed to read file';
      resolve({
        success: false,
        errors: [msg]
      });
    };
    
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Export data to Excel format
 */
export function exportToExcel<T extends Record<string, unknown>>(
  data: T[], 
  headers: (keyof T & string)[], 
  filename: string
): ExportResult {
  try {
    // Convert data to array format for Excel
    const excelData = [headers as string[]];
    for (const item of data) {
      excelData.push(headers.map(h => String(item[h] ?? '')));
    }
    
    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Export');
    
    const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    return {
      success: true,
      blob,
      fileName: filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      error: `Export failed: ${msg}`
    };
  }
}

/**
 * Download blob as file
 */
export function downloadFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}