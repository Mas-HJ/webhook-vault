import { IsString, IsUrl, IsOptional, IsBoolean } from 'class-validator';

export class CreateEndpointDto {
  @IsUrl({ require_tld: false }, { message: 'Must be a valid URL' })
  url: string;

  @IsString()
  @IsOptional()
  description?: string;
}

export class UpdateEndpointDto {
  @IsUrl({ require_tld: false }, { message: 'Must be a valid URL' })
  @IsOptional()
  url?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
