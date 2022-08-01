"use strict";

module.exports = {
    PromotionCountdownEventType: {
        None: "0",
        UntilCampaignStarts: "1",
        UntilCampaignEnds: "2",
        FromCampaignStartsToEnds : "3"
    },
    SearchFilters : {
        color: {
            id: /color/gi,
            name: "Color",
            model: "*/cartridge/models/search/attributeRefinementValue/color"
        },
        size: {
            id: "size",
            name: "Size",
            model: "*/cartridge/models/search/attributeRefinementValue/size"
        },
        gapIncDepartmentTags: {
            id: "gapIncDepartmentTags",
            name: "Department",
            model: "*/cartridge/models/search/attributeRefinementValue/radio"
        },
        primaryCategoryId: {
            id: "primaryCategoryId",
            name: "Category",
            model: "*/cartridge/models/search/attributeRefinementValue/category"
        }
    },
    Order: {
        INVALID_ORDER_NUMBER: 0
    },
    AUTH_RESPONSE_CODE: {
        Success: "SUCCESS",
        Fail: "FAIL",
        SoftDecline: "SOFTDECLINE"
    },
    OAuthProviders: {
        GAP_REG_USER_AUTHENTICATION: "GapRegUserAuthentication",
        GAP_GUEST_USER_AUTHENTICATION: "GapGuestAuthentication"
    },
    CC_FRAUD_VALIDATION_CODE: {
        Accept: "ACCEPT",
        Deny: "DENY",
        Challenge: "CHALLENGE",
        NotValidated: "NOT_VALIDATED"
    },
    AVS_STATUS: {
        Verified: "VERIFIED",
        NotVerified: "NOT_VERIFIED"
    }
};
