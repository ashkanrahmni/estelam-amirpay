import { Injectable, OnModuleInit, BadRequestException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import  { Model } from "mongoose";
import { AccountToIBAN } from "src/schema/account-to-iban.schema";
import { IBANInquiry } from "src/schema/iban-inquiry.schema";
import { CardInquiry } from "src/schema/card-inquiry.schema";
import { CardToAccount } from "src/schema/card-to-account.schema";
import { CardToIBAN } from "src/schema/card-to-iban.schema";
import { Matching, MatchingType } from "src/schema/matching.schema";
import { PostalInquiry } from "src/schema/postal-inquiry.schema";
import { IdentitySimilarity } from "src/schema/identity-similarity.schema";
import { AvailabilityCheck } from "src/schema/availability-check.schema";
import { IdentityInquiry } from "src/schema/identity-inquiry.schema";
import { RequestLog } from "src/schema/request-log.schema";
import { User } from "src/auth/schemas/user.schema";
import { Setting } from "src/schema/setting.schema";
import { JibitIdenticatorClient } from "../jibit/jibit-identicator-client";
import { RequestLogService } from "../request-log/request-log.service";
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
import { InquiryIdentityDto } from "./dto/inquiry-identity.dto";
import { getBankPersianName } from "../jibit/helpers/bank-name-translator";

@Injectable()
export class accountService implements OnModuleInit {
  private jibitClient: JibitIdenticatorClient;

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(AccountToIBAN.name) private readonly accountToIBANModel: Model<AccountToIBAN>,
    @InjectModel(IBANInquiry.name) private readonly ibanInquiryModel: Model<IBANInquiry>,
    @InjectModel(CardInquiry.name) private readonly cardInquiryModel: Model<CardInquiry>,
    @InjectModel(CardToAccount.name) private readonly cardToAccountModel: Model<CardToAccount>,
    @InjectModel(CardToIBAN.name) private readonly cardToIBANModel: Model<CardToIBAN>,
    @InjectModel(Matching.name) private readonly matchingModel: Model<Matching>,
    @InjectModel(PostalInquiry.name) private readonly postalInquiryModel: Model<PostalInquiry>,
    @InjectModel(IdentitySimilarity.name) private readonly identitySimilarityModel: Model<IdentitySimilarity>,
    @InjectModel(AvailabilityCheck.name) private readonly availabilityCheckModel: Model<AvailabilityCheck>,
    @InjectModel(IdentityInquiry.name) private readonly identityInquiryModel: Model<IdentityInquiry>,
    @InjectModel(RequestLog.name) private readonly requestLogModel: Model<RequestLog>,
    @InjectModel(Setting.name) private readonly settingModel: Model<Setting>,
    private readonly requestLogService: RequestLogService
  ) {}

  onModuleInit() {
    const apiKey = process.env.JIBIT_API_KEY || "";
    const secretKey = process.env.JIBIT_SECRET_KEY || "";
    this.jibitClient = new JibitIdenticatorClient(apiKey, secretKey);
  }

  /**
   * Get all settings from database
   * @returns Settings object
   */
  private async getSettings(): Promise<any> {
    const settings = await this.settingModel.findOne().lean();
    return settings || { commission: 0 };
  }

  /**
   * Deduct commission from wallet before making request
   * Gets wallet from user DB and commission from settings DB
   * @param userId User ID
   * @returns Commission amount deducted
   */
  private async deductCommissionFromWallet(userId: string): Promise<number> {
    // Get user and settings from database
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new BadRequestException("User not found");
    }
    
    const settings = await this.getSettings();
    const commission = settings.commission || 0;
    
    // Get current wallet from user
    const currentWallet = user.wallet ?? 0;
    
    // Check if wallet has enough balance for commission
    if (currentWallet < commission) {
      throw new BadRequestException("موجودی کیف پول کافی نیست");
    }
    
    // Calculate new wallet: wallet - commission
    const newWallet = currentWallet - commission;
    
    // Update wallet and usage
    user.wallet = newWallet;
    user.apiUsage = user.apiUsage || { totalRequests: 0 };
    user.apiUsage.totalRequests = (user.apiUsage.totalRequests || 0) + 1;
    user.apiUsage.lastRequestAt = new Date();
    
    // Mark wallet as modified to ensure it's saved
    user.markModified('wallet');
    user.markModified('apiUsage');
    
    await user.save();
    
    return commission;
  }




  async accountToIBAN(dto: AccountToIBANDto, userId: string, ipAddress?: string, userAgent?: string) {
    try {
      if (!dto.bankName || !dto.accountNumber) {
        throw new Error("Bank name and account number are required.");
      }

      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      const existingData = await this.accountToIBANModel.findOne({
        bankName: dto.bankName,
        accountNumber: dto.accountNumber,
      });

      if (existingData) {
        const responseData = {
          accountNumber: existingData.accountNumber,
          iban: existingData.iban,
          bankName: existingData.bankName,
          bankNamePersian: existingData.bankNamePersian,
          depositNumber: existingData.depositNumber,
          status: existingData.status,
          owners: existingData.owners,
        };
        
        await this.requestLogService.saveRequest({
          userId,
          endpoint: '/api/account/to-iban',
          method: 'POST',
          requestData: dto,
          responseData: { ...responseData, cached: true },
          success: true,
          ipAddress,
          userAgent,
          cost: commission, // Commission was deducted
          typeRequest: 'local',
        });
        
        return {
          success: true,
          data: responseData,
          message: "تبدیل شماره حساب به شبا با موفقیت انجام شد ",
          cached: true,
        };
      }

      const result = await this.jibitClient.accountToIBAN(
        dto.bankName as any,
        dto.accountNumber
      );

      const responseData = {
        accountNumber: result.number,
        iban: result.depositToIBANInfo.iban,
        bankName: result.depositToIBANInfo.bank,
        bankNamePersian: getBankPersianName(result.depositToIBANInfo.bank),
        depositNumber: result.ibanInfo.depositNumber,
        status: result.ibanInfo.status,
        owners: result.ibanInfo.owners,
      };

      await this.accountToIBANModel.create({
        ...responseData,
        success: true,
        message: "تبدیل شماره حساب به شبا با موفقیت انجام شد",
      });

      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/account/to-iban',
        method: 'POST',
        requestData: dto,
        responseData: { ...responseData, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission, // Commission was deducted before request
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: responseData,
        message: "تبدیل شماره حساب به شبا با موفقیت انجام شد",
        cached: false,
      };
    } catch (error: any) {
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/account/to-iban',
        method: 'POST',
        requestData: dto,
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error converting account to IBAN",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data || error.message || "Error converting account to IBAN"
      );
    }
  }

  async inquiryIBAN(dto: InquiryIBANDto, userId: string, ipAddress?: string, userAgent?: string) {
    try {
      if (!dto.iban) {
        throw new Error("IBAN is required.");
      }

      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      const existingData = await this.ibanInquiryModel.findOne({
        iban: dto.iban,
      });

      if (existingData) {
        const responseData = {
          iban: existingData.iban,
          bank: existingData.bank,
          bankNamePersian: existingData.bankNamePersian,
          depositNumber: existingData.depositNumber,
          status: existingData.status,
          owners: existingData.owners,
        };
        
        await this.requestLogService.saveRequest({
          userId,
          endpoint: '/api/iban/inquiry',
          method: 'POST',
          requestData: dto,
          responseData: { ...responseData, cached: true },
          success: true,
          ipAddress,
          userAgent,
          cost: commission, // Commission was deducted
          typeRequest: 'local',
        });
        
        return {
          success: true,
          data: responseData,
          message: "استعلام اطلاعات شبا با موفقیت انجام شد ",
          cached: true,
        };
      }

      const result = await this.jibitClient.inquiryIBAN(dto.iban);

      // Commission already deducted before request

      const responseData = {
        iban: result.value,
        bank: result.ibanInfo.bank,
        bankNamePersian: getBankPersianName(result.ibanInfo.bank),
        depositNumber: result.ibanInfo.depositNumber,
        status: result.ibanInfo.status,
        owners: result.ibanInfo.owners,
      };

      await this.ibanInquiryModel.create({
        ...responseData,
        success: true,
        message: "استعلام اطلاعات شبا با موفقیت انجام شد",
      });

      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/iban/inquiry',
        method: 'POST',
        requestData: dto,
        responseData: { ...responseData, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: responseData,
        message: "استعلام اطلاعات شبا با موفقیت انجام شد",
        cached: false,
      };
    } catch (error: any) {
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/iban/inquiry',
        method: 'POST',
        requestData: dto,
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error inquiring IBAN",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data || error.message || "Error inquiring IBAN"
      );
    }
  }

  async inquiryCard(dto: InquiryCardDto, userId: string, ipAddress?: string, userAgent?: string) {
    try {
      if (!dto.cardNumber) {
        throw new Error("Card number is required.");
      }

      const cardNumber = dto.cardNumber.replace(/\s/g, "");
      if (!/^\d{16}$/.test(cardNumber)) {
        throw new Error("Invalid card number format (must be 16 digits).");
      }

      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      const existingData = await this.cardInquiryModel.findOne({
        cardNumber: cardNumber,
      });

      if (existingData) {
        const responseData = {
          cardNumber: existingData.cardNumber,
          bank: existingData.bank,
          bankNamePersian: existingData.bankNamePersian,
          type: existingData.type,
          ownerName: existingData.ownerName,
          depositNumber: existingData.depositNumber,
        };
        
        await this.requestLogService.saveRequest({
          userId,
          endpoint: '/api/card/inquiry',
          method: 'POST',
          requestData: dto,
          responseData: { ...responseData, cached: true },
          success: true,
          ipAddress,
          userAgent,
          cost: commission, // Commission was deducted
          typeRequest: 'local',
        });
        
        return {
          success: true,
          data: responseData,
          message: "استعلام اطلاعات کارت با موفقیت انجام شد ",
          cached: true,
        };
      }

      const result = await this.jibitClient.inquiryCard(cardNumber);

      // Commission already deducted before request

      const responseData = {
        cardNumber: result.number,
        bank: result.cardInfo.bank,
        bankNamePersian: getBankPersianName(result.cardInfo.bank),
        type: result.cardInfo.type,
        ownerName: result.cardInfo.ownerName,
        depositNumber: result.cardInfo.depositNumber,
      };

      await this.cardInquiryModel.create({
        ...responseData,
        success: true,
        message: "استعلام اطلاعات کارت با موفقیت انجام شد",
      });

      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/card/inquiry',
        method: 'POST',
        requestData: dto,
        responseData: { ...responseData, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: responseData,
        message: "استعلام اطلاعات کارت با موفقیت انجام شد",
        cached: false,
      };
    } catch (error: any) {
      // Log failed request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/card/inquiry',
        method: 'POST',
        requestData: dto,
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error inquiring card",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data || error.message || "Error inquiring card"
      );
    }
  }

  async cardToAccount(dto: CardToAccountDto, userId: string, ipAddress?: string, userAgent?: string) {
    try {
      if (!dto.cardNumber) {
        throw new Error("Card number is required.");
      }

      const cardNumber = dto.cardNumber.replace(/\s/g, "");

      // Check wallet balance first
      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      // Check if data exists in database by cardNumber only
      const existingData = await this.cardToAccountModel.findOne({
        cardNumber: cardNumber,
      });

      if (existingData) {
        const responseData = {
          cardNumber: existingData.cardNumber,
          type: existingData.type,
          bank: existingData.bank,
          depositNumber: existingData.depositNumber,
        };
        
        await this.requestLogService.saveRequest({
          userId,
          endpoint: '/api/card/to-account',
          method: 'POST',
          requestData: dto,
          responseData: { ...responseData, cached: true },
          success: true,
          ipAddress,
          userAgent,
          cost: commission, // Commission was deducted
          typeRequest: 'local',
        });
        
        return {
          success: true,
          data: responseData,
          message: "تبدیل کارت به حساب با موفقیت انجام شد ",
          cached: true,
        };
      }

      // If not found, call Jibit API
      const result = await this.jibitClient.cardToAccount(cardNumber);

      // Deduct from wallet and update usage after successful API call
      // Commission already deducted before request

      const responseData = {
        cardNumber: result.number,
        type: result.type,
        bank: result.depositInfo.bank,
        depositNumber: result.depositInfo.depositNumber,
      };

      // Save to database (without userId)
      await this.cardToAccountModel.create({
        ...responseData,
        success: true,
        message: "تبدیل کارت به حساب با موفقیت انجام شد",
      });

      // Log request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/card/to-account',
        method: 'POST',
        requestData: dto,
        responseData: { ...responseData, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: responseData,
        message: "تبدیل کارت به حساب با موفقیت انجام شد",
        cached: false,
      };
    } catch (error: any) {
      // Log failed request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/card/to-account',
        method: 'POST',
        requestData: dto,
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error converting card to account",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data || error.message || "Error converting card to account"
      );
    }
  }

  async cardToIBAN(dto: InquiryCardDto, userId: string, ipAddress?: string, userAgent?: string) {
    try {
      if (!dto.cardNumber) {
        throw new Error("Card number is required.");
      }

      const cardNumber = dto.cardNumber.replace(/\s/g, "");

      // Check wallet balance first
      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      // Check if data exists in database by cardNumber only
      const existingData = await this.cardToIBANModel.findOne({
        cardNumber: cardNumber,
      });

      if (existingData) {
        const responseData = {
          cardNumber: existingData.cardNumber,
          type: existingData.type,
          iban: existingData.iban,
          bank: existingData.bank,
          depositNumber: existingData.depositNumber,
          status: existingData.status,
          owners: existingData.owners,
        };
        
        await this.requestLogService.saveRequest({
          userId,
          endpoint: '/api/card/to-iban',
          method: 'POST',
          requestData: dto,
          responseData: { ...responseData, cached: true },
          success: true,
          ipAddress,
          userAgent,
          cost: commission, // Commission was deducted
          typeRequest: 'local',
        });
        
        return {
          success: true,
          data: responseData,
          message: "تبدیل کارت به شبا با موفقیت انجام شد ",
          cached: true,
        };
      }

      // If not found, call Jibit API
      const result = await this.jibitClient.cardToIBAN(cardNumber);

      // Deduct from wallet and update usage after successful API call
      // Commission already deducted before request

      const responseData = {
        cardNumber: result.number,
        type: result.type,
        iban: result.ibanInfo.iban,
        bank: result.ibanInfo.bank,
        depositNumber: result.ibanInfo.depositNumber,
        status: result.ibanInfo.status,
        owners: result.ibanInfo.owners,
      };

      // Save to database (without userId)
      await this.cardToIBANModel.create({
        ...responseData,
        success: true,
        message: "تبدیل کارت به شبا با موفقیت انجام شد",
      });

      // Log request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/card/to-iban',
        method: 'POST',
        requestData: dto,
        responseData: { ...responseData, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: responseData,
        message: "تبدیل کارت به شبا با موفقیت انجام شد",
        cached: false,
      };
    } catch (error: any) {
      // Log failed request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/card/to-iban',
        method: 'POST',
        requestData: dto,
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error converting card to IBAN",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data || error.message || "Error converting card to IBAN"
      );
    }
  }

  async isCardToIBANAccessible(userId: string, ipAddress?: string, userAgent?: string) {
    try {
      // Check wallet balance first
      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      // Check if data exists in database (availability check is general, check most recent)
      const existingData = await this.availabilityCheckModel.findOne({})
        .sort({ createdAt: -1 }); // Get most recent

      // Return cached data if exists and is less than 1 hour old
      if (existingData) {
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        const createdAt = (existingData as any).createdAt || existingData._id.getTimestamp();
        if (createdAt > oneHourAgo) {
          const responseData = existingData.availabilityReport;
          
          await this.requestLogService.saveRequest({
            userId,
            endpoint: '/api/availability/card-to-iban',
            method: 'POST',
            requestData: {},
            responseData: { ...responseData, cached: true },
            success: true,
            ipAddress,
            userAgent,
            cost: commission, // Commission was deducted
            typeRequest: 'local',
          });
          
          return {
            success: true,
            data: responseData,
            message: "بررسی وضعیت در دسترس بودن سرویس با موفقیت انجام شد ",
            cached: true,
          };
        }
      }

      // If not found or expired, call Jibit API
      const result = await this.jibitClient.isCardToIBANAccessible();
      
      // Deduct from wallet and update usage after successful API call
      // Commission already deducted before request
      
      // Save to database (without userId)
      await this.availabilityCheckModel.create({
        availabilityReport: result,
        success: true,
        message: "بررسی وضعیت در دسترس بودن سرویس با موفقیت انجام شد",
      });

      // Log request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/availability/card-to-iban',
        method: 'POST',
        requestData: {},
        responseData: { ...result, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: result,
        message: "بررسی وضعیت در دسترس بودن سرویس با موفقیت انجام شد",
        cached: false,
      };
    } catch (error: any) {
      // Log failed request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/availability/card-to-iban',
        method: 'POST',
        requestData: {},
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error checking card to IBAN accessibility",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data ||
          error.message ||
          "Error checking card to IBAN accessibility"
      );
    }
  }

  async matchingIBANWithNationalCode(dto: MatchingIBANWithNationalCodeDto, userId: string, ipAddress?: string, userAgent?: string) {
    try {
      if (!dto.iban || !dto.nationalCode || !dto.birthDate) {
        throw new Error("IBAN, national code, and birth date are required.");
      }

      if (!/^\d{10}$/.test(dto.nationalCode)) {
        throw new Error("Invalid national code format (must be 10 digits).");
      }

      // Check wallet balance first
      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      // Check if data exists in database by iban, nationalCode, and birthDate
      const existingData = await this.matchingModel.findOne({
        type: MatchingType.IBAN_NATIONAL_CODE,
        iban: dto.iban,
        nationalCode: dto.nationalCode,
        birthDate: dto.birthDate,
      });

      if (existingData) {
        const responseData = {
          matched: existingData.matched,
          iban: existingData.iban,
          nationalCode: existingData.nationalCode,
          birthDate: existingData.birthDate,
        };
        
        await this.requestLogService.saveRequest({
          userId,
          endpoint: '/api/matching/iban/national-code',
          method: 'POST',
          requestData: dto,
          responseData: { ...responseData, cached: true },
          success: true,
          ipAddress,
          userAgent,
          cost: commission, // Commission was deducted
          typeRequest: 'local',
        });
        
        return {
          success: true,
          data: responseData,
          message: existingData.matched ? "تطبیق موفق بود " : "تطبیق ناموفق بود ",
          cached: true,
        };
      }

      // If not found, call Jibit API
      const matched = await this.jibitClient.matchingIBANWithNationalCode(
        dto.iban,
        dto.nationalCode,
        dto.birthDate
      );

      // Deduct from wallet and update usage after successful API call
      // Commission already deducted before request

      const responseData = {
        matched,
        iban: dto.iban,
        nationalCode: dto.nationalCode,
        birthDate: dto.birthDate,
      };

      // Save to database (without userId)
      await this.matchingModel.create({
        type: MatchingType.IBAN_NATIONAL_CODE,
        matched,
        iban: dto.iban,
        nationalCode: dto.nationalCode,
        birthDate: dto.birthDate,
        success: true,
        message: matched ? "تطبیق موفق بود" : "تطبیق ناموفق بود",
      });

      // Log request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/matching/iban/national-code',
        method: 'POST',
        requestData: dto,
        responseData: { ...responseData, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: responseData,
        message: matched ? "تطبیق موفق بود" : "تطبیق ناموفق بود",
        cached: false,
      };
    } catch (error: any) {
      // Log failed request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/matching/iban/national-code',
        method: 'POST',
        requestData: dto,
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error matching IBAN with national code",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data ||
          error.message ||
          "Error matching IBAN with national code"
      );
    }
  }

  async matchingIBANWithFirstLastName(dto: MatchingIBANWithFirstLastNameDto, userId: string, ipAddress?: string, userAgent?: string) {
    try {
      if (!dto.iban || !dto.fullName) {
        throw new Error("IBAN and full name are required.");
      }

      // Check wallet balance first
      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      // Check if data exists in database by iban and fullName
      const existingData = await this.matchingModel.findOne({
        type: MatchingType.IBAN_NAME,
        iban: dto.iban,
        fullName: dto.fullName,
      });

      if (existingData) {
        const responseData = {
          matched: existingData.matched,
          iban: existingData.iban,
          fullName: existingData.fullName,
        };
        
        await this.requestLogService.saveRequest({
          userId,
          endpoint: '/api/matching/iban/name',
          method: 'POST',
          requestData: dto,
          responseData: { ...responseData, cached: true },
          success: true,
          ipAddress,
          userAgent,
          cost: commission, // Commission was deducted
          typeRequest: 'local',
        });
        
        return {
          success: true,
          data: responseData,
          message: existingData.matched ? "تطبیق موفق بود " : "تطبیق ناموفق بود ",
          cached: true,
        };
      }

      // If not found, call Jibit API
      const matched = await this.jibitClient.matchingIBANWithFirstLastName(
        dto.iban,
        dto.fullName
      );

      // Deduct from wallet and update usage after successful API call
      // Commission already deducted before request

      const responseData = {
        matched,
        iban: dto.iban,
        fullName: dto.fullName,
      };

      // Save to database (without userId)
      await this.matchingModel.create({
        type: MatchingType.IBAN_NAME,
        matched,
        iban: dto.iban,
        fullName: dto.fullName,
        success: true,
        message: matched ? "تطبیق موفق بود" : "تطبیق ناموفق بود",
      });

      // Log request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/matching/iban/name',
        method: 'POST',
        requestData: dto,
        responseData: { ...responseData, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: responseData,
        message: matched ? "تطبیق موفق بود" : "تطبیق ناموفق بود",
        cached: false,
      };
    } catch (error: any) {
      // Log failed request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/matching/iban/name',
        method: 'POST',
        requestData: dto,
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error matching IBAN with name",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data || error.message || "Error matching IBAN with name"
      );
    }
  }

  async matchingCardWithFirstLastName(dto: MatchingCardWithFirstLastNameDto, userId: string, ipAddress?: string, userAgent?: string) {
    try {
      if (!dto.cardNumber || !dto.fullName) {
        throw new Error("Card number and full name are required.");
      }

      // Check wallet balance first
      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      // Check if data exists in database by cardNumber and fullName
      const existingData = await this.matchingModel.findOne({
        type: MatchingType.CARD_NAME,
        cardNumber: dto.cardNumber,
        fullName: dto.fullName,
      });

      if (existingData) {
        const responseData = {
          matched: existingData.matched,
          cardNumber: existingData.cardNumber,
          fullName: existingData.fullName,
        };
        
        await this.requestLogService.saveRequest({
          userId,
          endpoint: '/api/matching/card/name',
          method: 'POST',
          requestData: dto,
          responseData: { ...responseData, cached: true },
          success: true,
          ipAddress,
          userAgent,
          cost: commission, // Commission was deducted
          typeRequest: 'local',
        });
        
        return {
          success: true,
          data: responseData,
          message: existingData.matched ? "تطبیق موفق بود " : "تطبیق ناموفق بود ",
          cached: true,
        };
      }

      // If not found, call Jibit API
      const matched = await this.jibitClient.matchingCardWithFirstLastName(
        dto.cardNumber,
        dto.fullName
      );

      // Deduct from wallet and update usage after successful API call
      // Commission already deducted before request

      const responseData = {
        matched,
        cardNumber: dto.cardNumber,
        fullName: dto.fullName,
      };

      // Save to database (without userId)
      await this.matchingModel.create({
        type: MatchingType.CARD_NAME,
        matched,
        cardNumber: dto.cardNumber,
        fullName: dto.fullName,
        success: true,
        message: matched ? "تطبیق موفق بود" : "تطبیق ناموفق بود",
      });

      // Log request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/matching/card/name',
        method: 'POST',
        requestData: dto,
        responseData: { ...responseData, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: responseData,
        message: matched ? "تطبیق موفق بود" : "تطبیق ناموفق بود",
        cached: false,
      };
    } catch (error: any) {
      // Log failed request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/matching/card/name',
        method: 'POST',
        requestData: dto,
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error matching card with name",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data || error.message || "Error matching card with name"
      );
    }
  }

  async matchingAccountWithFirstLastName(
    dto: MatchingAccountWithFirstLastNameDto,
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ) {
    try {
      if (!dto.depositNumber || !dto.bankName || !dto.fullName) {
        throw new Error("Deposit number, bank, and full name are required.");
      }

      // Check wallet balance first
      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      // Check if data exists in database by depositNumber, bankName, and fullName
      const existingData = await this.matchingModel.findOne({
        type: MatchingType.ACCOUNT_NAME,
        depositNumber: dto.depositNumber,
        bankName: dto.bankName,
        fullName: dto.fullName,
      });

      if (existingData) {
        const responseData = {
          matched: existingData.matched,
          depositNumber: existingData.depositNumber,
          bankName: existingData.bankName,
          fullName: existingData.fullName,
        };
        
        await this.requestLogService.saveRequest({
          userId,
          endpoint: '/api/matching/account/name',
          method: 'POST',
          requestData: dto,
          responseData: { ...responseData, cached: true },
          success: true,
          ipAddress,
          userAgent,
          cost: commission, // Commission was deducted
          typeRequest: 'local',
        });
        
        return {
          success: true,
          data: responseData,
          message: existingData.matched ? "تطبیق موفق بود " : "تطبیق ناموفق بود ",
          cached: true,
        };
      }

      // If not found, call Jibit API
      const matched = await this.jibitClient.matchingAccountWithFirstLastName(
        dto.depositNumber,
        dto.bankName as any,
        dto.fullName
      );

      // Deduct from wallet and update usage after successful API call
      // Commission already deducted before request

      const responseData = {
        matched,
        depositNumber: dto.depositNumber,
        bankName: dto.bankName,
        fullName: dto.fullName,
      };

      // Save to database (without userId)
      await this.matchingModel.create({
        type: MatchingType.ACCOUNT_NAME,
        matched,
        depositNumber: dto.depositNumber,
        bankName: dto.bankName,
        fullName: dto.fullName,
        success: true,
        message: matched ? "تطبیق موفق بود" : "تطبیق ناموفق بود",
      });

      // Log request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/matching/account/name',
        method: 'POST',
        requestData: dto,
        responseData: { ...responseData, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: responseData,
        message: matched ? "تطبیق موفق بود" : "تطبیق ناموفق بود",
        cached: false,
      };
    } catch (error: any) {
      // Log failed request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/matching/account/name',
        method: 'POST',
        requestData: dto,
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error matching account with name",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data ||
          error.message ||
          "Error matching account with name"
      );
    }
  }

  async matchingCardWithNationalCode(dto: MatchingCardWithNationalCodeDto, userId: string, ipAddress?: string, userAgent?: string) {
    try {
      if (!dto.cardNumber || !dto.nationalCode || !dto.birthDate) {
        throw new Error("Card number, national code, and birth date are required.");
      }

      if (!/^\d{10}$/.test(dto.nationalCode)) {
        throw new Error("Invalid national code format (must be 10 digits).");
      }

      // Check wallet balance first
      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      // Check if data exists in database by cardNumber, nationalCode, and birthDate
      const existingData = await this.matchingModel.findOne({
        type: MatchingType.CARD_NATIONAL_CODE,
        cardNumber: dto.cardNumber,
        nationalCode: dto.nationalCode,
        birthDate: dto.birthDate,
      });

      if (existingData) {
        const responseData = {
          matched: existingData.matched,
          cardNumber: existingData.cardNumber,
          nationalCode: existingData.nationalCode,
          birthDate: existingData.birthDate,
        };
        
        await this.requestLogService.saveRequest({
          userId,
          endpoint: '/api/matching/card/national-code',
          method: 'POST',
          requestData: dto,
          responseData: { ...responseData, cached: true },
          success: true,
          ipAddress,
          userAgent,
          cost: commission, // Commission was deducted
          typeRequest: 'local',
        });
        
        return {
          success: true,
          data: responseData,
          message: existingData.matched ? "تطبیق موفق بود " : "تطبیق ناموفق بود ",
          cached: true,
        };
      }

      // If not found, call Jibit API
      const matched = await this.jibitClient.matchingCardWithNationalCode(
        dto.cardNumber,
        dto.nationalCode,
        dto.birthDate
      );

      // Deduct from wallet and update usage after successful API call
      // Commission already deducted before request

      const responseData = {
        matched,
        cardNumber: dto.cardNumber,
        nationalCode: dto.nationalCode,
        birthDate: dto.birthDate,
      };

      // Save to database (without userId)
      await this.matchingModel.create({
        type: MatchingType.CARD_NATIONAL_CODE,
        matched,
        cardNumber: dto.cardNumber,
        nationalCode: dto.nationalCode,
        birthDate: dto.birthDate,
        success: true,
        message: matched ? "تطبیق موفق بود" : "تطبیق ناموفق بود",
      });

      // Log request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/matching/card/national-code',
        method: 'POST',
        requestData: dto,
        responseData: { ...responseData, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: responseData,
        message: matched ? "تطبیق موفق بود" : "تطبیق ناموفق بود",
        cached: false,
      };
    } catch (error: any) {
      // Log failed request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/matching/card/national-code',
        method: 'POST',
        requestData: dto,
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error matching card with national code",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data ||
          error.message ||
          "Error matching card with national code"
      );
    }
  }

  async matchingNationalCodeWithMobileNo(
    dto: MatchingNationalCodeWithMobileNoDto,
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ) {
    try {
      if (!dto.mobileNumber || !dto.nationalCode) {
        throw new Error("Mobile number and national code are required.");
      }

      const normalizedMobile = dto.mobileNumber.replace(/^0/, "");

      // Check wallet balance first
      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      // Check if data exists in database by mobileNumber and nationalCode
      const existingData = await this.matchingModel.findOne({
        type: MatchingType.MOBILE_NATIONAL_CODE,
        mobileNumber: normalizedMobile,
        nationalCode: dto.nationalCode,
      });

      if (existingData) {
        const responseData = {
          matched: existingData.matched,
          mobileNumber: existingData.mobileNumber,
          nationalCode: existingData.nationalCode,
        };
        
        await this.requestLogService.saveRequest({
          userId,
          endpoint: '/api/matching/mobile/national-code',
          method: 'POST',
          requestData: dto,
          responseData: { ...responseData, cached: true },
          success: true,
          ipAddress,
          userAgent,
          cost: commission, // Commission was deducted
          typeRequest: 'local',
        });
        
        return {
          success: true,
          data: responseData,
          message: existingData.matched ? "تطبیق موفق بود " : "تطبیق ناموفق بود ",
          cached: true,
        };
      }

      // If not found, call Jibit API
      const matched = await this.jibitClient.matchingNationalCodeWithMobileNo(
        dto.mobileNumber,
        dto.nationalCode
      );

      // Deduct from wallet and update usage after successful API call
      // Commission already deducted before request

      const responseData = {
        matched,
        mobileNumber: normalizedMobile,
        nationalCode: dto.nationalCode,
      };

      // Save to database (without userId)
      await this.matchingModel.create({
        type: MatchingType.MOBILE_NATIONAL_CODE,
        matched,
        mobileNumber: normalizedMobile,
        nationalCode: dto.nationalCode,
        success: true,
        message: matched ? "تطبیق موفق بود" : "تطبیق ناموفق بود",
      });

      // Log request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/matching/mobile/national-code',
        method: 'POST',
        requestData: dto,
        responseData: { ...responseData, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: responseData,
        message: matched ? "تطبیق موفق بود" : "تطبیق ناموفق بود",
        cached: false,
      };
    } catch (error: any) {
      // Log failed request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/matching/mobile/national-code',
        method: 'POST',
        requestData: dto,
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error matching national code with mobile",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data ||
          error.message ||
          "Error matching national code with mobile"
      );
    }
  }

  async inqueryPostalCode(dto: InqueryPostalCodeDto, userId: string, ipAddress?: string, userAgent?: string) {
    try {
      if (!dto.postalCode) {
        throw new Error("Postal code is required.");
      }

      // Check wallet balance first
      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      // Check if data exists in database by postalCode only
      const existingData = await this.postalInquiryModel.findOne({
        postalCode: dto.postalCode,
      });

      if (existingData) {
        const responseData = {
          code: existingData.code,
          postalCode: existingData.postalCode,
          address: existingData.address,
          province: existingData.province,
          district: existingData.district,
          street: existingData.street,
          floor: existingData.floor,
          no: existingData.no,
        };
        
        await this.requestLogService.saveRequest({
          userId,
          endpoint: '/api/postal/inquiry',
          method: 'POST',
          requestData: dto,
          responseData: { ...responseData, cached: true },
          success: true,
          ipAddress,
          userAgent,
          cost: commission, // Commission was deducted
          typeRequest: 'local',
        });
        
        return {
          success: true,
          data: responseData,
          message: "استعلام کد پستی با موفقیت انجام شد ",
          cached: true,
        };
      }

      // If not found, call Jibit API
      const result = await this.jibitClient.inqueryPostalCode(dto.postalCode);

      // Deduct from wallet and update usage after successful API call
      // Commission already deducted before request

      const responseData = {
        code: result.code,
        postalCode: result.addressInfo.postalCode,
        address: result.addressInfo.address,
        province: result.addressInfo.Province,
        district: result.addressInfo.district,
        street: result.addressInfo.street,
        floor: result.addressInfo.floor,
        no: result.addressInfo.no,
      };

      // Save to database (without userId)
      await this.postalInquiryModel.create({
        ...responseData,
        success: true,
        message: "استعلام کد پستی با موفقیت انجام شد",
      });

      // Log request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/postal/inquiry',
        method: 'POST',
        requestData: dto,
        responseData: { ...responseData, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: responseData,
        message: "استعلام کد پستی با موفقیت انجام شد",
        cached: false,
      };
    } catch (error: any) {
      // Log failed request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/postal/inquiry',
        method: 'POST',
        requestData: dto,
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error inquiring postal code",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data || error.message || "Error inquiring postal code"
      );
    }
  }

  async identitySimilarity(dto: IdentitySimilarityDto, userId: string, ipAddress?: string, userAgent?: string) {
    try {
      if (!dto.nationalCode || !dto.birthDate) {
        throw new Error("National code and birth date are required.");
      }

      // Check wallet balance first
      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      // Build query for cache check by nationalCode and birthDate
      const cacheQuery: any = {
        nationalCode: dto.nationalCode,
        birthDate: dto.birthDate,
      };
      
      // Add optional fields to query if provided
      if (dto.firstName) cacheQuery.firstName = dto.firstName;
      if (dto.lastName) cacheQuery.lastName = dto.lastName;
      if (dto.fullName) cacheQuery.fullName = dto.fullName;
      if (dto.fatherName) cacheQuery.fatherName = dto.fatherName;

      // Check if data exists in database
      const existingData = await this.identitySimilarityModel.findOne(cacheQuery);

      if (existingData) {
        const responseData = {
          similarity: existingData.similarity,
          details: existingData.details,
        };
        
        await this.requestLogService.saveRequest({
          userId,
          endpoint: '/api/identity/similarity',
          method: 'POST',
          requestData: dto,
          responseData: { ...responseData, cached: true },
          success: true,
          ipAddress,
          userAgent,
          cost: commission, // Commission was deducted
          typeRequest: 'local',
        });
        
        return {
          success: true,
          data: responseData,
          message: "بررسی شباهت هویت با موفقیت انجام شد ",
          cached: true,
        };
      }

      // If not found, call Jibit API
      const result = await this.jibitClient.identitySimilarity(
        dto.nationalCode,
        dto.birthDate,
        dto.firstName,
        dto.lastName,
        dto.fullName,
        dto.fatherName
      );

      // Deduct from wallet and update usage after successful API call
      // Commission already deducted before request

      const responseData = {
        similarity: result.fullNameSimilarityPercentage,
        details: {
          firstName: result.firstNameSimilarityPercentage,
          lastName: result.lastNameSimilarityPercentage,
          fatherName: result.fatherNameSimilarityPercentage,
          birthDate: "MATCH",
        },
      };

      // Save to database (without userId)
      await this.identitySimilarityModel.create({
        nationalCode: dto.nationalCode,
        birthDate: dto.birthDate,
        firstName: dto.firstName,
        lastName: dto.lastName,
        fullName: dto.fullName,
        fatherName: dto.fatherName,
        similarity: result.fullNameSimilarityPercentage,
        details: {
          firstName: result.firstNameSimilarityPercentage,
          lastName: result.lastNameSimilarityPercentage,
          fatherName: result.fatherNameSimilarityPercentage,
          birthDate: "MATCH",
        },
        success: true,
        message: "بررسی شباهت هویت با موفقیت انجام شد",
      });

      // Log request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/identity/similarity',
        method: 'POST',
        requestData: dto,
        responseData: { ...responseData, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: responseData,
        message: "بررسی شباهت هویت با موفقیت انجام شد",
        cached: false,
      };
    } catch (error: any) {
      // Log failed request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/identity/similarity',
        method: 'POST',
        requestData: dto,
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error checking identity similarity",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data ||
          error.message ||
          "Error checking identity similarity"
      );
    }
  }

  async getBalanceDiscountByDayMonthYear(yearMonthDay: string, userId: string, ipAddress?: string, userAgent?: string) {
    try {
      if (!yearMonthDay) {
        throw new Error("سال، ماه و روز باید وارد شود.");
      }
      
      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);
      
      const result = await this.jibitClient.GetBalancediscountbyDayMonthYear(yearMonthDay);

      // Log request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/report/balance',
        method: 'GET',
        requestData: { yearMonthDay },
        responseData: { ...result, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: result,
        message: "گزارش  با موفقیت دریافت شد",
      };
    } catch (error: any) {
      // Log failed request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/report/balance',
        method: 'GET',
        requestData: { yearMonthDay },
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error getting balance discount report",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data ||
          error.message ||
          "Error getting balance discount report"
      );
    }
  }

  async inquiryIdentity(dto: InquiryIdentityDto, userId: string, ipAddress?: string, userAgent?: string) {
    try {
      if (!dto.nationalCode || !dto.birthDate) {
        throw new Error("National code and birth date are required.");
      }

      if (!/^\d{10}$/.test(dto.nationalCode)) {
        throw new Error("Invalid national code format (must be 10 digits).");
      }

      if (!/^\d{8}$/.test(dto.birthDate)) {
        throw new Error("Invalid birth date format (must be 8 digits: YYYYmmDD).");
      }

      // Check wallet balance first
      // Deduct commission from wallet before making request
      const commission = await this.deductCommissionFromWallet(userId);

      // Check if data exists in database by nationalCode and birthDate
      const existingData = await this.identityInquiryModel.findOne({
        nationalCode: dto.nationalCode,
        birthDate: dto.birthDate,
      });

      if (existingData) {
        const responseData = {
          nationalCode: existingData.nationalCode,
          birthDate: existingData.birthDate,
          identityInfo: existingData.identityInfo,
        };
        
        await this.requestLogService.saveRequest({
          userId,
          endpoint: '/api/identity/inquiry',
          method: 'POST',
          requestData: dto,
          responseData: { ...responseData, cached: true },
          success: true,
          ipAddress,
          userAgent,
          cost: commission, // Commission was deducted
          typeRequest: 'local',
        });
        
        return {
          success: true,
          data: responseData,
          message: "استعلام اطلاعات هویتی با موفقیت انجام شد ",
          cached: true,
        };
      }

      // If not found, call Jibit API
      const result = await this.jibitClient.inquiryIdentity(
        dto.nationalCode,
        dto.birthDate
      );

      // Deduct from wallet and update usage after successful API call
      // Commission already deducted before request

      const responseData = {
        nationalCode: result.nationalCode,
        birthDate: result.birthDate,
        identityInfo: result.identityInfo,
      };

      // Save to database (without userId)
      await this.identityInquiryModel.create({
        ...responseData,
        success: true,
        message: "استعلام اطلاعات هویتی با موفقیت انجام شد",
      });

      // Log request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/identity/inquiry',
        method: 'POST',
        requestData: dto,
        responseData: { ...responseData, cached: false },
        success: true,
        ipAddress,
        userAgent,
        cost: commission,
        typeRequest: 'jibit',
      });

      return {
        success: true,
        data: responseData,
        message: "استعلام اطلاعات هویتی با موفقیت انجام شد",
        cached: false,
      };
    } catch (error: any) {
      // Log failed request
      await this.requestLogService.saveRequest({
        userId,
        endpoint: '/api/identity/inquiry',
        method: 'POST',
        requestData: dto,
        responseData: null,
        success: false,
        errorMessage: error?.response?.data || error.message || "Error inquiring identity information",
        ipAddress,
        userAgent,
        cost: 0,
      });
      throw new Error(
        error?.response?.data ||
          error.message ||
          "Error inquiring identity information"
      );
    }
  }
}
