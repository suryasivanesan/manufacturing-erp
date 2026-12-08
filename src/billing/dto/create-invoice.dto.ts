import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateInvoiceItemDto {
  @IsString()
  @IsNotEmpty({ message: 'Product ID is required' })
  productId!: string;

  @IsNumber()
  @Min(0.001, { message: 'Quantity must be greater than 0' })
  quantity!: number;

  @IsNumber()
  @Min(0, { message: 'Unit price cannot be negative' })
  @IsOptional()
  unitPrice?: number;
}

export class CreateInvoiceDto {
  @IsString()
  @IsNotEmpty({ message: 'Customer name is required' })
  customerName!: string;

  @IsString()
  @IsOptional()
  customerPhone?: string;

  @IsEmail({}, { message: 'Customer email must be valid' })
  @IsOptional()
  customerEmail?: string;

  @IsString()
  @IsOptional()
  customerAddress?: string;

  @IsString()
  @IsOptional()
  customerGstin?: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  taxPercent?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  discountAmount?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  paidAmount?: number;

  @IsIn(['DRAFT', 'ISSUED', 'PAID', 'PARTIAL'])
  @IsOptional()
  status?: 'DRAFT' | 'ISSUED' | 'PAID' | 'PARTIAL';

  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  billDate?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'At least one product line item is required' })
  @ValidateNested({ each: true })
  @Type(() => CreateInvoiceItemDto)
  items!: CreateInvoiceItemDto[];
}
