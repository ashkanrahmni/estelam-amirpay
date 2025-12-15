import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  Request,
  HttpException,
  HttpStatus,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiProperty,
  ApiBearerAuth,
  ApiQuery,
} from "@nestjs/swagger";
import { accountService } from "./account.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { AuthService } from "../auth/auth.service";
import { RequestLogService } from "../request-log/request-log.service";
import { CreateCodeDto } from "./dto/create-code.dto";
import { AccountToIBANDto } from "./dto/account-to-iban.dto";
import { InquiryIBANDto } from "./dto/inquiry-iban.dto";
import { InquiryCardDto } from "./dto/inquiry-card.dto";
import { CardToAccountDto } from "./dto/card-to-account.dto";
import { MatchingIBANWithNationalCodeDto } from "./dto/matching-iban-national-code.dto";
import { MatchingIBANWithFirstLastNameDto } from "./dto/matching-iban-name.dto";
import { MatchingCardWithFirstLastNameDto } from "./dto/matching-card-name.dto";
import { MatchingAccountWithFirstLastNameDto } from "./dto/matching-account-name.dto";
import { MatchingCardWithNationalCodeDto } from "./dto/matching-card-national-code.dto";
import { MatchingNationalCodeWithMobileNoDto } from "./dto/matching-mobile-national-code.dto";
import { InqueryPostalCodeDto } from "./dto/inquiry-postal-code.dto";
import { IdentitySimilarityDto } from "./dto/identity-similarity.dto";
import { AvailabilityCheckDto } from "./dto/availability-check.dto";
import { InquiryIdentityDto } from "./dto/inquiry-identity.dto";
import { BalanceDiscountReportDto } from "./dto/balance-discount-report.dto";
import { AdminGuard } from "../auth/admin.guard";

@ApiTags("Service Validation")
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller("api")
export class AccountController {
  constructor(
    private readonly accountService: accountService,
    private readonly authService: AuthService,
    private readonly requestLogService: RequestLogService,
  ) {}

  private getErrorMessage(error: any): string {
    if (typeof error?.message === 'string') {
      return error.message;
    }
    if (typeof error?.message === 'object') {
      return JSON.stringify(error.message);
    }
    if (error?.response?.data) {
      return typeof error.response.data === 'string' 
        ? error.response.data 
        : JSON.stringify(error.response.data);
    }
    if (typeof error === 'string') {
      return error;
    }
    return 'An unexpected error occurred';
  }

  @Post("account/to-iban")
  @ApiOperation({
    summary: "تبدیل شماره حساب بانکی به شماره شبا",
    description: "تبدیل شماره حساب بانکی به شماره شبا",
  })
  @ApiResponse({
    status: 200,
    description: "data",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async accountToIBAN(@Body() dto: AccountToIBANDto, @Request() req) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.accountToIBAN(dto, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      const errorMessage = this.getErrorMessage(error);
      throw new HttpException(
        {
          success: false,
          error: errorMessage,
          message: "خطا در تبدیل شماره حساب به شبا",
        },
        errorMessage.includes("required") || errorMessage.includes("Invalid")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("iban/inquiry")
  @ApiOperation({
    summary: "استعلام اطلاعات کامل یک شماره شبا",
    description: "استعلام اطلاعات کامل یک شماره شبا",
  })
  @ApiResponse({
    status: 200,
    description: "Successfully retrieved IBAN information",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async inquiryIBAN(@Body() dto: InquiryIBANDto, @Request() req) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.inquiryIBAN(dto, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      const errorMessage = this.getErrorMessage(error);
      throw new HttpException(
        {
          success: false,
          error: errorMessage,
          message: "خطا در استعلام اطلاعات شبا",
        },
        errorMessage.includes("required")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("card/inquiry")
  @ApiOperation({
    summary: "استعلام اطلاعات کامل یک شماره کارت بانکی",
    description: "استعلام اطلاعات کامل یک کارت بانکی",
  })
  @ApiResponse({
    status: 200,
    description: "Successfully retrieved card information",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async inquiryCard(@Body() dto: InquiryCardDto, @Request() req) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.inquiryCard(dto, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: "خطا در استعلام اطلاعات کارت",
        },
        error.message.includes("required") || error.message.includes("Invalid")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("card/to-account")
  @ApiOperation({
    summary: "تبدیل شماره کارت بانکی به شماره حساب بانکی",
    description: "دریافت شماره حساب مرتبط با کارت بانکی",
  })
  @ApiResponse({
    status: 200,
    description: "Successfully converted card to account",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async cardToAccount(@Body() dto: CardToAccountDto, @Request() req) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.cardToAccount(dto, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id); 
      return result;
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: "خطا در تبدیل کارت به حساب",
        },
        error.message.includes("required")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("card/to-iban")
  @ApiOperation({
    summary: "تبدیل شماره کارت بانکی به شماره شبا",
    description: "دریافت شماره شبا مرتبط با کارت بانکی",
  })
  @ApiResponse({
    status: 200,
    description: "Successfully converted card to IBAN",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async cardToIBAN(@Body() dto: InquiryCardDto, @Request() req) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.cardToIBAN(dto, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: "خطا در تبدیل کارت به شبا",
        },
        error.message.includes("required")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("availability/card-to-iban")
  @ApiOperation({
    summary: "Check if card to IBAN service is accessible",
    description: "بررسی وضعیت در دسترس بودن سرویس تبدیل کارت به شبا برای هر بانک",
  })
  @ApiResponse({
    status: 200,
    description: "Successfully checked accessibility",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async isCardToIBANAccessible(@Body() dto: AvailabilityCheckDto, @Request() req) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.isCardToIBANAccessible(req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: "خطا در بررسی وضعیت در دسترس بودن سرویس",
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("matching/iban/national-code")
  @ApiOperation({
    summary: "تطبیق شماره شبا با کد ملی و تاریخ تولد شخص",
    description: "بررسی تطبیق شماره شبا با کد ملی و تاریخ تولد شخص",
  })
  @ApiResponse({
    status: 200,
    description: "Successfully matched IBAN with national code",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async matchingIBANWithNationalCode(@Body() dto: MatchingIBANWithNationalCodeDto, @Request() req) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.matchingIBANWithNationalCode(dto, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: "خطا در تطبیق شبا با کد ملی",
        },
        error.message.includes("required") || error.message.includes("Invalid")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("matching/iban/name")
  @ApiOperation({
    summary: "تطبیق شماره شبا با نام و نام خانوادگی شخص",
    description: "بررسی تطبیق شماره شبا با نام و نام خانوادگی",
  })
  @ApiResponse({
    status: 200,
    description: "Successfully matched IBAN with name",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async matchingIBANWithFirstLastName(@Body() dto: MatchingIBANWithFirstLastNameDto, @Request() req) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.matchingIBANWithFirstLastName(dto, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: "خطا در تطبیق شبا با نام",
        },
        error.message.includes("required")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("matching/card/name")
  @ApiOperation({
    summary: "تطبیق شماره کارت بانکی با نام و نام خانوادگی شخص",
    description: "بررسی تطبیق کارت با نام و نام خانوادگی",
  })
  @ApiResponse({
    status: 200,
    description: "Successfully matched card with name",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async matchingCardWithFirstLastName(@Body() dto: MatchingCardWithFirstLastNameDto, @Request() req) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.matchingCardWithFirstLastName(dto, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: "خطا در تطبیق کارت با نام",
        },
        error.message.includes("required")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("matching/account/name")
  @ApiOperation({
    summary: "تطبیق شماره حساب بانکی با نام و نام خانوادگی شخص",
    description: "بررسی تطبیق حساب بانکی با نام و نام خانوادگی",
  })
  @ApiResponse({
    status: 200,
    description: "Successfully matched account with name",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async matchingAccountWithFirstLastName(
    @Body() dto: MatchingAccountWithFirstLastNameDto,
    @Request() req
  ) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.matchingAccountWithFirstLastName(dto, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: "خطا در تطبیق حساب با نام",
        },
        error.message.includes("required")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("matching/card/national-code")
  @ApiOperation({
    summary: "تطبیق شماره کارت بانکی با کد ملی و تاریخ تولد شخص",
    description: "بررسی تطبیق کارت با کد ملی و تاریخ تولد",
  })
  @ApiResponse({
    status: 200,
    description: "data",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async matchingCardWithNationalCode(@Body() dto: MatchingCardWithNationalCodeDto, @Request() req) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.matchingCardWithNationalCode(dto, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: "خطا در تطبیق کارت با کد ملی",
        },
        error.message.includes("required") || error.message.includes("Invalid")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("matching/mobile/national-code")
  @ApiOperation({
    summary: "تطبیق شماره موبایل با کد ملی",
    description: "بررسی تطبیق شماره موبایل با کد ملی",
  })
  @ApiResponse({
    status: 200,
    description: "Successfully matched mobile with national code",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async matchingNationalCodeWithMobileNo(
    @Body() dto: MatchingNationalCodeWithMobileNoDto,
    @Request() req
  ) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.matchingNationalCodeWithMobileNo(dto, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: "خطا در تطبیق موبایل با کد ملی",
        },
        error.message.includes("required")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("postal/inquiry")
  @ApiOperation({
    summary: "استعلام اطلاعات آدرس از روی کد پستی",
    description: "دریافت اطلاعات آدرس از روی کد پستی",
  })
  @ApiResponse({
    status: 200,
    description: "data",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async inqueryPostalCode(@Body() dto: InqueryPostalCodeDto, @Request() req) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.inqueryPostalCode(dto, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: "خطا در استعلام کد پستی",
        },
        error.message.includes("required")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("identity/similarity")
  @ApiOperation({
    summary: "بررسی  اطلاعات هویتی ارائه شده با اطلاعات رسمی",
    description: "بررسی  اطلاعات هویتی ارائه شده با اطلاعات رسمی",
  })
  @ApiResponse({
    status: 200,
    description: "Successfully checked identity similarity",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async identitySimilarity(@Body() dto: IdentitySimilarityDto, @Request() req) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.identitySimilarity(dto, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: "خطا در بررسی شباهت هویت",
        },
        error.message.includes("required")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get("report/balance")
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiOperation({
    summary: "دریافت گزارش روزانه",
    description: "دریافت گزارش  بر اساس سال، ماه و روز",
  })
  @ApiQuery({
    name: 'yearMonthDay',
    description: 'سال، ماه و روز باید وارد شود (مثال: 040918).',
    example: '040918',
    required: true,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: "گزارش موفقیت دریافت شد",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  @ApiResponse({ status: 403, description: "Forbidden - Admin access required" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async getBalanceDiscountByDayMonthYear(@Query() dto: BalanceDiscountReportDto, @Request() req) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.getBalanceDiscountByDayMonthYear(dto.yearMonthDay, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      const errorMessage = this.getErrorMessage(error);
      throw new HttpException(
        {
          success: false,
          error: errorMessage,
          message: "خطا در دریافت گزارش روزانه",
        },
        errorMessage.includes("required") || errorMessage.includes("Invalid")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("identity/inquiry")
  @ApiOperation({
    summary: "استعلام اطلاعات هویتی",
    description: "با استفاده از این وب سرویس میتوان اطلاعات هویتی فرد مورد نظر را استعلام کرد",
  })
  @ApiResponse({
    status: 200,
    description: "استعلام اطلاعات هویتی با موفقیت انجام شد",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  @ApiResponse({ status: 500, description: "Internal server error" })
  async inquiryIdentity(@Body() dto: InquiryIdentityDto, @Request() req) {
    try {
      const ipAddress = this.requestLogService.getIpAddress(req);
      const userAgent = this.requestLogService.getUserAgent(req);
      const result = await this.accountService.inquiryIdentity(dto, req.user._id, ipAddress, userAgent);
      await this.authService.incrementApiUsage(req.user._id);
      return result;
    } catch (error: any) {
      const errorMessage = this.getErrorMessage(error);
      throw new HttpException(
        {
          success: false,
          error: errorMessage,
          message: "خطا در استعلام اطلاعات هویتی",
        },
        errorMessage.includes("required") || errorMessage.includes("Invalid")
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}
