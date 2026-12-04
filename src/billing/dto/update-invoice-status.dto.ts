import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class UpdateInvoiceStatusDto {
  @IsIn(['DRAFT', 'ISSUED', 'PAID', 'PARTIAL', 'CANCELLED'])
  status!: 'DRAFT' | 'ISSUED' | 'PAID' | 'PARTIAL' | 'CANCELLED';

  @IsNumber()
  @Min(0)
  @IsOptional()
  paidAmount?: number;

  @IsString()
  @IsOptional()
  notes?: string;
}
