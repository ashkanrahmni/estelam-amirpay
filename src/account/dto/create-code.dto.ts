import { ApiProperty } from "@nestjs/swagger";
import { IsString, IsNotEmpty } from "class-validator";

export class CreateCodeDto {
  @ApiProperty({
    description: "تابع ایجاد رمز تراکنش",
    default: "DoReqOTP",
  })
  @IsString()
  @IsNotEmpty()
  function: string;

  @ApiProperty({ description: "تعریف شده", default: "Req" })
  @IsString()
  @IsNotEmpty()
  opration: string;

  @ApiProperty({ description: "شماره کارت" })
  @IsString()
  @IsNotEmpty()
  cardNo: string;
}
