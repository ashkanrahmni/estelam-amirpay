import {
  JibitClientOptions,
  Bank,
  AccountToIBANResponse,
  InquiryIBANResponse,
  InquiryCardResponse,
  CardToAccountResponse,
  CardToIBANResponse,
  AvailabilityReport,
  IdentitySimilarityResponse,
  InqueryPostalCodeResponse,
  IsCardToIBANAccessibleResponse,
  MatchingResponse,
  InquiryIdentityResponse,
} from './common';
import { BaseJibitClient } from './base-jibit-client';

export class JibitIdenticatorClient extends BaseJibitClient {
  private readonly endPoints = {
    matching: '/v1/services/matching',
    availability: '/v1/services/availability',
    cards: '/v1/cards',
    ibans: '/v1/ibans',
    deposits: '/v1/deposits',
    postal: '/v1/services/postal',
    identitySimilarity: '/v1/services/identity/similarity',
    identity: '/v1/services/identity',
  };

  constructor(apiKey: string, secretKey: string, options?: JibitClientOptions) {
    super(apiKey, secretKey, options);
  }

  private normalizeIBAN(iban: string): string {
    if (!iban) {
      throw new Error('invalid IBAN value');
    }
    let normalizedIBAN = iban.toUpperCase().trim();
    if (!normalizedIBAN.startsWith('IR')) {
      normalizedIBAN = `IR${iban}`;
    }
    return normalizedIBAN;
  }

  public async accountToIBAN(
    bankName: Bank,
    accountNumber: string
  ): Promise<AccountToIBANResponse> {
    return this.get<AccountToIBANResponse>(this.endPoints.deposits, {
      bank: bankName,
      number: accountNumber,
      iban: true,
    });
  }

  public async inquiryIBAN(iban: string): Promise<InquiryIBANResponse> {
    return this.get<InquiryIBANResponse>(this.endPoints.ibans, {
      value: iban,
    });
  }

  public async inquiryCard(
    cardNumber: string
  ): Promise<InquiryCardResponse> {
    return this.get<InquiryCardResponse>(this.endPoints.cards, {
      number: cardNumber,
    });
  }

  public async cardToAccount(
    card: string
  ): Promise<CardToAccountResponse> {
    return this.get<CardToAccountResponse>(this.endPoints.cards, {
      number: card,
      deposit: true,
    });
  }

  public async cardToIBAN(cardNumber: string): Promise<CardToIBANResponse> {
    return this.get<CardToIBANResponse>(this.endPoints.cards, {
      number: cardNumber,
      iban: true,
    });
  }

  public async isCardToIBANAccessible(): Promise<AvailabilityReport> {
    return (
      await this.get<IsCardToIBANAccessibleResponse>(
        this.endPoints.availability,
        { cardToIBAN: true }
      )
    )?.availabilityReport;
  }

  public async matchingIBANWithNationalCode(
    iban: string,
    nationalCode: string,
    birthDate: string
  ): Promise<boolean> {
    iban = this.normalizeIBAN(iban);
    if (birthDate.indexOf('/') > -1) {
      birthDate = birthDate.replace(/\//g, '');
    }
    return (
      await this.get<MatchingResponse>(this.endPoints.matching, {
        iban,
        nationalCode,
        birthDate,
      })
    ).matched;
  }

  public async matchingIBANWithFirstLastName(
    iban: string,
    fullName: string
  ): Promise<boolean> {
    const result = await this.get<MatchingResponse>(this.endPoints.matching, {
      iban,
      name: fullName,
    });
    return result.matched;
  }

  public async matchingCardWithFirstLastName(
    cardNumber: string,
    fullName: string
  ): Promise<boolean> {
    const result = await this.get<MatchingResponse>(this.endPoints.matching, {
      cardNumber,
      name: fullName,
    });
    return result.matched;
  }

  public async matchingAccountWithFirstLastName(
    depositNumber: string,
    bank: Bank,
    fullName: string
  ): Promise<boolean> {
    const result = await this.get<MatchingResponse>(this.endPoints.matching, {
      bank,
      depositNumber,
      name: fullName,
    });
    return result.matched;
  }

  public async matchingCardWithNationalCode(
    cardNumber: string,
    nationalCode: string,
    birthDate: string
  ): Promise<boolean> {
    const result = await this.get<MatchingResponse>(this.endPoints.matching, {
      cardNumber,
      nationalCode,
      birthDate,
    });
    return result.matched;
  }

  public async matchingNationalCodeWithMobileNo(
    mobileNumber: string,
    nationalCode: string
  ): Promise<boolean> {
    const result = await this.get<MatchingResponse>(this.endPoints.matching, {
      mobileNumber,
      nationalCode,
    });
    return result.matched;
  }

  public async inqueryPostalCode(
    postalCode: string
  ): Promise<InqueryPostalCodeResponse> {
    return this.get<InqueryPostalCodeResponse>(this.endPoints.postal, {
      code: postalCode,
    });
  }

  public async identitySimilarity(
    nationalCode: string,
    birthDate: string,
    firstName?: string,
    lastName?: string,
    fullName?: string,
    fatherName?: string
  ): Promise<IdentitySimilarityResponse> {
    return this.get<IdentitySimilarityResponse>(
      this.endPoints.identitySimilarity,
      {
        nationalCode,
        birthDate,
        firstName,
        lastName,
        fullName,
        fatherName,
      }
    );
  }

  public async GetBalancediscountbyDayMonthYear(
    yearMonthDay: string
  ): Promise<any[]> {
    const result = await this.get<any[]>(`/v1/reports/daily?yearMonthDay=${yearMonthDay}`);
    return result;
  }

  public async inquiryIdentity(
    nationalCode: string,
    birthDate: string
  ): Promise<InquiryIdentityResponse> {
    if (birthDate.indexOf('/') > -1) {
      birthDate = birthDate.replace(/\//g, '');
    }
    return this.get<InquiryIdentityResponse>(this.endPoints.identity, {
      nationalCode,
      birthDate,
    });
  }
}

