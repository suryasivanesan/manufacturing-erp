import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class UpdateRawMaterialDto {
  @IsString()
  @IsOptional()
  materialCode?: string;

  @IsString()
  @IsOptional()
  code?: string;

  @IsString()
  @IsOptional()
  sku?: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsNumber()
  @Min(0, { message: 'Approved rate must be non-negative' })
  @IsOptional()
  approvedRate?: number;

  @IsNumber()
  @Min(0, { message: 'Cost price must be non-negative' })
  @IsOptional()
  costPrice?: number;

  @IsNumber()
  @Min(0, { message: 'Valuation price must be non-negative' })
  @IsOptional()
  valuationPrice?: number;

  @IsNumber()
  @Min(0, { message: 'Selling / valuation price must be non-negative' })
  @IsOptional()
  sellingPrice?: number;

  @IsNumber()
  @Min(0, { message: 'Rate must be non-negative' })
  @IsOptional()
  rate?: number;

  @IsNumber()
  @Min(0, { message: 'Unit price must be non-negative' })
  @IsOptional()
  unitPrice?: number;

  @IsString()
  @IsOptional()
  unit?: string;

  @IsNumber()
  @Min(0, { message: 'Current stock must be non-negative' })
  @IsOptional()
  currentStock?: number;

  @IsNumber()
  @Min(0, { message: 'Stock must be non-negative' })
  @IsOptional()
  stock?: number;

  @IsNumber()
  @Min(0, { message: 'Quantity must be non-negative' })
  @IsOptional()
  quantity?: number;

  @IsNumber()
  @Min(0, { message: 'Reorder threshold must be non-negative' })
  @IsOptional()
  reorderLevel?: number;

  @IsNumber()
  @Min(0, { message: 'Min stock must be non-negative' })
  @IsOptional()
  minStock?: number;

  @IsNumber()
  @Min(0, { message: 'Low stock threshold must be non-negative' })
  @IsOptional()
  lowStockThreshold?: number;

  @IsString()
  @IsOptional()
  status?: string;

  @IsString()
  @IsOptional()
  supplierName?: string;

  @IsString()
  @IsOptional()
  storageLocation?: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  reason?: string;
}
