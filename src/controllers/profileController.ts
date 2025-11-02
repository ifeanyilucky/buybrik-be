import { Response } from "express";
import { AuthRequest, IUserModel } from "../types";
import User from "../models/User";
import { asyncHandler, NotFoundError, ValidationError } from "../middleware";

// @desc    Get user profile
// @route   GET /api/v1/profile
// @access  Private
export const getProfile = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new NotFoundError("User");
    }

    // Populate additional data if needed
    const user = await (User as IUserModel)
      .findById(req.user._id)
      .select("-password")
      .populate("referredBy", "firstName lastName email");

    if (!user) {
      throw new NotFoundError("User");
    }

    (res as any).success(
      {
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
          isEmailVerified: user.isEmailVerified,
          isPhoneVerified: user.isPhoneVerified,
          profilePicture: user.profilePicture,
          dateOfBirth: user.dateOfBirth,
          gender: user.gender,
          address: user.address,
          kycStatus: user.kycStatus,
          kycLevel: user.kycLevel,
          kycDocuments: user.kycDocuments,
          investmentProfile: user.investmentProfile,
          bankingDetails: user.bankingDetails,
          wallet: user.wallet,
          securitySettings: user.securitySettings,
          preferences: user.preferences,
          role: user.role,
          permissions: user.permissions,
          accountStatus: user.accountStatus,
          occupation: user.occupation,
          employer: user.employer,
          annualIncome: user.annualIncome,
          sourceOfFunds: user.sourceOfFunds,
          taxIdentificationNumber: user.taxIdentificationNumber,
          referralCode: user.referralCode,
          referredBy: user.referredBy,
          referralCount: user.referralCount,
          referralEarnings: user.referralEarnings,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      },
      "Profile fetched successfully"
    );
  }
);

// @desc    Update user profile
// @route   PUT /api/v1/profile
// @access  Private
export const updateProfile = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new NotFoundError("User");
    }

    const {
      firstName,
      lastName,
      dateOfBirth,
      gender,
      address,
      occupation,
      employer,
      annualIncome,
      sourceOfFunds,
      taxIdentificationNumber,
    } = req.body;

    const user = await (User as IUserModel).findById(req.user._id);
    if (!user) {
      throw new NotFoundError("User");
    }

    // Update basic profile information
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (dateOfBirth) user.dateOfBirth = new Date(dateOfBirth);
    if (gender) user.gender = gender;
    if (address) user.address = address;
    if (occupation) user.occupation = occupation;
    if (employer) user.employer = employer;
    if (annualIncome) user.annualIncome = annualIncome;
    if (sourceOfFunds) user.sourceOfFunds = sourceOfFunds;
    if (taxIdentificationNumber)
      user.taxIdentificationNumber = taxIdentificationNumber;

    await user.save();

    (res as any).success(
      {
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
          dateOfBirth: user.dateOfBirth,
          gender: user.gender,
          address: user.address,
          occupation: user.occupation,
          employer: user.employer,
          annualIncome: user.annualIncome,
          sourceOfFunds: user.sourceOfFunds,
          taxIdentificationNumber: user.taxIdentificationNumber,
          updatedAt: user.updatedAt,
        },
      },
      "Profile updated successfully"
    );
  }
);

// @desc    Update investment profile
// @route   PUT /api/v1/profile/investment
// @access  Private
export const updateInvestmentProfile = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new NotFoundError("User");
    }

    const {
      riskTolerance,
      investmentGoals,
      investmentHorizon,
      monthlyInvestmentCapacity,
      totalInvestmentCapacity,
      preferredPropertyTypes,
      preferredLocations,
      minimumInvestmentAmount,
    } = req.body;

    const user = await (User as IUserModel).findById(req.user._id);
    if (!user) {
      throw new NotFoundError("User");
    }

    // Initialize investment profile if it doesn't exist
    if (!user.investmentProfile) {
      user.investmentProfile = {
        riskTolerance: "moderate",
        investmentGoals: [],
        investmentHorizon: "medium_term",
        monthlyInvestmentCapacity: 0,
        totalInvestmentCapacity: 0,
        preferredPropertyTypes: [],
        preferredLocations: [],
        minimumInvestmentAmount: 50000,
      };
    }

    // Update investment profile
    if (riskTolerance) user.investmentProfile.riskTolerance = riskTolerance;
    if (investmentGoals)
      user.investmentProfile.investmentGoals = investmentGoals;
    if (investmentHorizon)
      user.investmentProfile.investmentHorizon = investmentHorizon;
    if (monthlyInvestmentCapacity !== undefined)
      user.investmentProfile.monthlyInvestmentCapacity =
        monthlyInvestmentCapacity;
    if (totalInvestmentCapacity !== undefined)
      user.investmentProfile.totalInvestmentCapacity = totalInvestmentCapacity;
    if (preferredPropertyTypes)
      user.investmentProfile.preferredPropertyTypes = preferredPropertyTypes;
    if (preferredLocations)
      user.investmentProfile.preferredLocations = preferredLocations;
    if (minimumInvestmentAmount)
      user.investmentProfile.minimumInvestmentAmount = minimumInvestmentAmount;

    await user.save();

    (res as any).success(
      {
        investmentProfile: user.investmentProfile,
      },
      "Investment profile updated successfully"
    );
  }
);

// @desc    Update banking details
// @route   PUT /api/v1/profile/banking
// @access  Private
export const updateBankingDetails = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new NotFoundError("User");
    }

    const { bankName, accountNumber, accountName, bankCode, bvn } = req.body;

    const user = await (User as IUserModel).findById(req.user._id);
    if (!user) {
      throw new NotFoundError("User");
    }

    // Initialize banking details if it doesn't exist
    if (!user.bankingDetails) {
      user.bankingDetails = {
        isVerified: false,
        bvnVerified: false,
      };
    }

    // Update banking details
    if (bankName) user.bankingDetails.bankName = bankName;
    if (accountNumber) user.bankingDetails.accountNumber = accountNumber;
    if (accountName) user.bankingDetails.accountName = accountName;
    if (bankCode) user.bankingDetails.bankCode = bankCode;
    if (bvn) user.bankingDetails.bvn = bvn;

    // Reset verification status when details are updated
    user.bankingDetails.isVerified = false;
    user.bankingDetails.verificationDate = undefined;

    await user.save();

    (res as any).success(
      {
        bankingDetails: user.bankingDetails,
      },
      "Banking details updated successfully"
    );
  }
);

// @desc    Update security settings
// @route   PUT /api/v1/profile/security
// @access  Private
export const updateSecuritySettings = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new NotFoundError("User");
    }

    const {
      twoFactorEnabled,
      twoFactorMethod,
      biometricEnabled,
      loginNotifications,
      transactionNotifications,
      suspiciousActivityAlerts,
    } = req.body;

    const user = await (User as IUserModel).findById(req.user._id);
    if (!user) {
      throw new NotFoundError("User");
    }

    // Initialize security settings if it doesn't exist
    if (!user.securitySettings) {
      user.securitySettings = {
        twoFactorEnabled: false,
        twoFactorMethod: "sms",
        biometricEnabled: false,
        loginNotifications: true,
        transactionNotifications: true,
        suspiciousActivityAlerts: true,
        passwordChangeRequired: false,
      };
    }

    // Update security settings
    if (twoFactorEnabled !== undefined)
      user.securitySettings.twoFactorEnabled = twoFactorEnabled;
    if (twoFactorMethod)
      user.securitySettings.twoFactorMethod = twoFactorMethod;
    if (biometricEnabled !== undefined)
      user.securitySettings.biometricEnabled = biometricEnabled;
    if (loginNotifications !== undefined)
      user.securitySettings.loginNotifications = loginNotifications;
    if (transactionNotifications !== undefined)
      user.securitySettings.transactionNotifications = transactionNotifications;
    if (suspiciousActivityAlerts !== undefined)
      user.securitySettings.suspiciousActivityAlerts = suspiciousActivityAlerts;

    await user.save();

    (res as any).success(
      {
        securitySettings: user.securitySettings,
      },
      "Security settings updated successfully"
    );
  }
);

// @desc    Update preferences
// @route   PUT /api/v1/profile/preferences
// @access  Private
export const updatePreferences = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new NotFoundError("User");
    }

    const { notifications, privacy, language, currency, timezone, dateFormat } =
      req.body;

    const user = await (User as IUserModel).findById(req.user._id);
    if (!user) {
      throw new NotFoundError("User");
    }

    // Initialize preferences if it doesn't exist
    if (!user.preferences) {
      user.preferences = {
        notifications: {
          email: true,
          push: true,
          sms: false,
          investmentUpdates: true,
          marketUpdates: true,
          dividendNotifications: true,
          propertyListings: true,
          securityAlerts: true,
        },
        privacy: {
          profileVisibility: "public",
          showInvestmentAmount: false,
          showPortfolioValue: true,
          allowContactByInvestors: false,
        },
        language: "en",
        currency: "NGN",
        timezone: "Africa/Lagos",
        dateFormat: "DD/MM/YYYY",
      };
    }

    // Update notifications
    if (notifications) {
      if (notifications.email !== undefined)
        user.preferences.notifications.email = notifications.email;
      if (notifications.push !== undefined)
        user.preferences.notifications.push = notifications.push;
      if (notifications.sms !== undefined)
        user.preferences.notifications.sms = notifications.sms;
      if (notifications.investmentUpdates !== undefined)
        user.preferences.notifications.investmentUpdates =
          notifications.investmentUpdates;
      if (notifications.marketUpdates !== undefined)
        user.preferences.notifications.marketUpdates =
          notifications.marketUpdates;
      if (notifications.dividendNotifications !== undefined)
        user.preferences.notifications.dividendNotifications =
          notifications.dividendNotifications;
      if (notifications.propertyListings !== undefined)
        user.preferences.notifications.propertyListings =
          notifications.propertyListings;
      if (notifications.securityAlerts !== undefined)
        user.preferences.notifications.securityAlerts =
          notifications.securityAlerts;
    }

    // Update privacy settings
    if (privacy) {
      if (privacy.profileVisibility)
        user.preferences.privacy.profileVisibility = privacy.profileVisibility;
      if (privacy.showInvestmentAmount !== undefined)
        user.preferences.privacy.showInvestmentAmount =
          privacy.showInvestmentAmount;
      if (privacy.showPortfolioValue !== undefined)
        user.preferences.privacy.showPortfolioValue =
          privacy.showPortfolioValue;
      if (privacy.allowContactByInvestors !== undefined)
        user.preferences.privacy.allowContactByInvestors =
          privacy.allowContactByInvestors;
    }

    // Update general preferences
    if (language) user.preferences.language = language;
    if (currency) user.preferences.currency = currency;
    if (timezone) user.preferences.timezone = timezone;
    if (dateFormat) user.preferences.dateFormat = dateFormat;

    await user.save();

    (res as any).success(
      {
        preferences: user.preferences,
      },
      "Preferences updated successfully"
    );
  }
);

// @desc    Upload profile picture
// @route   POST /api/v1/profile/picture
// @access  Private
export const uploadProfilePicture = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new NotFoundError("User");
    }

    // This would typically handle file upload to cloud storage
    // For now, we'll assume the URL is provided in the request body
    const { profilePictureUrl } = req.body;

    if (!profilePictureUrl) {
      throw new ValidationError("Profile picture URL is required");
    }

    const user = await (User as IUserModel).findById(req.user._id);
    if (!user) {
      throw new NotFoundError("User");
    }

    user.profilePicture = profilePictureUrl;
    await user.save();

    (res as any).success(
      {
        profilePicture: user.profilePicture,
      },
      "Profile picture updated successfully"
    );
  }
);

// @desc    Get user statistics
// @route   GET /api/v1/profile/stats
// @access  Private
export const getUserStats = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new NotFoundError("User");
    }

    const user = await (User as IUserModel).findById(req.user._id);
    if (!user) {
      throw new NotFoundError("User");
    }

    // Calculate user statistics
    const stats = {
      totalProperties: user.wallet?.propertiesCount || 0,
      totalInvested: user.wallet?.totalInvested || 0,
      totalEarnings: user.wallet?.totalEarnings || 0,
      monthlyEarnings: user.wallet?.monthlyEarnings || 0,
      currentBalance: user.wallet?.balance || 0,
      kycLevel: user.kycLevel || 1,
      kycStatus: user.kycStatus,
      referralCount: user.referralCount || 0,
      referralEarnings: user.referralEarnings || 0,
      accountAge: Math.floor(
        (Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24)
      ), // days
    };

    (res as any).success(
      {
        stats,
      },
      "User statistics fetched successfully"
    );
  }
);
