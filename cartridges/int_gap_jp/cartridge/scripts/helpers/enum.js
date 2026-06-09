"use strict";

module.exports = {
    Order: {
        INVALID_ORDER_NUMBER: 0,
        ORDER_PURPOSE: "REGULAR",
        ORDER_TYPE_SALES: "SALES",
        LINE_OF_BUSINESS: "SPECIALTY",
        ORIGINATING_CLIENT_APP: "SFCCJP",
        ELIGIBLE_RETURN_LOCATION: "Online",
        ORIGINATING_DEVICE_INTERACTION: "SELFSERVE",
        ITEM_TYPE_MERCH: "MERCH",
        ORDER_TYPE_SELLERID: "SFCCJP",
        LOCATION_ID: "online",
        SHIPPING_METHOD_STANDARD: "standardShipping",
        SHIPPING_METHOD_ID_STANDARD: "STANDARD", 
        LINE_OF_BUSINESS_NAME:"LINE_OF_BUSINESS",
        CLIENT: "cx-japan-ecom-team",
        Requested_By: "Self"   
    },
    Pricing: {
        CHARGE_CATEGORY_SHIP_AND_HANDLE: "ShipAndHandle",
        CHARGE_CATEGORY_PRICE: "Price",
        CHARGE_CATEGORY_PLCC_DISCOUNT: "PLCCDiscount",
        CHARGE_CATEGORY_DISCOUNT: "Discount",
        CHARGE_CATEGORY_LINE_DISCOUNT: "LineDiscount",
        TAX_TYPE_VAT: "VAT",
        PRICE_TYPE_REGULAR: "REGULAR",
        PRICE_TYPE_MARKDOWN: "MARKDOWN",
        PRICE_TYPE_PROMOTION: "PROMOTIONAL",
        PRICE_BREAKDOWN_REASON:"Sales",
    },
    Promotions: {
        DISCOUNT_TYPE_PCTOFF: "PCTOFF",
        DISCOUNT_TYPE_MUPS: "MUPS",
        DISCOUNT_TYPE_DOLLOFF: "DOLLOFF",
        DISCOUNT_TYPE_PERCENT_OFF: "Percent Off",
        DISCOUNT_TYPE_DOLLAR_OFF: "Dollar Off",
        DISCOUNT_TYPE_FIXED_PRICE: "Fixed Price",
        DISCOUNT_TYPE_SHIPPING_UPGRADE: "Shipping Upgrade",
        DISCOUNT_TYPE_GIFT_WITH_PURCHASE: "Gift with Purchase",
        PROMO_REASON_CODE_QUALIFIED: "Qualified"
    },
    PaymentStatus: {
        AUTHORIZED: "AUTHORIZATION",
        DECLINED: "SOFT_DECLINED",
        NOT_ATTEMPTED: "NOT_ATTEMPTED",
        ERROR: "ERROR",
        SOFTDECLINE: "SOFTDECLINE"
    },
    PlaceOrderStatus: {
        SOFTDECLINE: "SOFT_DECLINE"
    },
    Brand: {
        BRAND_CODE_DEFAULT: "GP",
        MARKET_CODE_DEFAULT: "JP",
        BANANA_REPUBLIC_FACTORY_STORE: "BRFS",
        NAMESPACE: {
            "GAP": "GAP",
            "BANANA REPUBLIC": "BR"
        }
    },
    Headless_Brand:{
        "GAP": "GAP",
        "BANANA_REPUBLIC": "BANANA_REPUBLIC"
    },
    AUTH_RESPONSE_CODE: {
        Success: "SUCCESS",
        Fail: "FAIL",
        SoftDecline: "SOFTDECLINE"
    },
    CC_FRAUD_VALIDATION_CODE: {
        Accept: "ACCEPT",
        Deny: "DENY",
        Challenge: "CHALLENGE",
        NotValidated: "NOT_VALIDATED"
    },
    PAYPAY_FRAUD_VALIDATION_CODE: {
        Accept: "ACCEPT",
        Deny: "DENY",
        NotEligible: "NOT_ELIGIBLE",
        NotValidated: "NOT_VALIDATED"
    },
    AVS_STATUS: {
        Verified: "VERIFIED",
        NotVerified: "NOT_VERIFIED",
        Validated:"VALIDATED",
        UserVerified: "USER_VERIFIED",
        AvsVerified: "AVS_VERIFIED",
        AvsServiceDown: "AVS_SERVICE_DOWN"
    },
    Customer: {
        ACCOUNT_TYPE_GUEST: "GUEST",
        ACCOUNT_OMS_TYPE_GUEST: "GUEST",
        ACCOUNT_OMS_TYPE_MEMBER: "MEMBER",
        ACCOUNT_TYPE_WEB: "WEB",
        PROFILE_TYPE_ECOM:"ECOM",
        ERROR_CODE_PROFILE_EXISTS: 7,
        CRM: {
            TRANSACTION_COUNT_MAX: 2
        },
        MARIGOLD: {
            TRANSACTION_COUNT_MAX: 2
        }
    },
    AUTH_RESPONSE_DETAILS: {
        XSYNTHETIC_STATUS: "XSYNTHETIC"
    },
    ThreeDSConstants: {
        challengeWindowSize: '05',
        messageType: "CReq",
        cres: "U",
        threeDSCompInd: "N"
    },
    PaymentMethod: {
        mode: "APPLE_PAY"
    },
    GiftCard: {
        identifier_format: "VAULT_ID",
        identifier_type: "GIFT_CARD"

    }
};
