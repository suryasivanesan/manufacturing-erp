import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateEmployeeDto {
  @IsString()
  @IsNotEmpty({ message: 'Employee name is required' })
  name!: string;

  @IsString()
  @IsOptional()
  employeeCode?: string;

  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  department?: string;

  @IsString()
  @IsOptional()
  role?: string;

  @IsString()
  @IsOptional()
  designation?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  attendanceDays?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  attendance?: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  totalWorkingDays?: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  attendancePercent?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  baseSalary?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  increments?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  deductions?: number;

  @IsString()
  @IsOptional()
  status?: string; // ACTIVE | TERMINATED

  @IsBoolean()
  @IsOptional()
  createLogin?: boolean;

  @IsString()
  @IsOptional()
  password?: string;
}

export class UpdateEmployeeDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  employeeCode?: string;

  @IsString()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  department?: string;

  @IsString()
  @IsOptional()
  role?: string;

  @IsString()
  @IsOptional()
  designation?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  attendanceDays?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  attendance?: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  totalWorkingDays?: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  attendancePercent?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  baseSalary?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  increments?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  deductions?: number;

  @IsString()
  @IsOptional()
  status?: string; // ACTIVE | TERMINATED

  @IsString()
  @IsOptional()
  terminationReason?: string;
}

export class TerminateEmployeeDto {
  @IsString()
  @IsOptional()
  status?: string; // TERMINATED | ACTIVE

  @IsString()
  @IsOptional()
  action?: string; // TERMINATE | REACTIVATE

  @IsString()
  @IsOptional()
  reason?: string;

  @IsString()
  @IsOptional()
  terminationReason?: string;
}
