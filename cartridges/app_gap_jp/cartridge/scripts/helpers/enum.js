"use strict";

module.exports = Object.assign((module.superModule || {}), {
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
        assignedCategoryIds: {
            id: "assignedCategoryIds",
            name: "Category",
            model: "*/cartridge/models/search/attributeRefinementValue/category"
        },
        gapIncwashTags: {
            id: "gapIncwashTags",
            name: "Wash",
            model: "*/cartridge/models/search/attributeRefinementValue/checkbox"
        },
        gapIncfabricTags: {
            id: "gapIncfabricTags",
            name: "Fabric",
            model: "*/cartridge/models/search/attributeRefinementValue/checkbox"
        },
        gapIncfitTags: {
            id: "gapIncfitTags",
            name: "Fit Camp",
            model: "*/cartridge/models/search/attributeRefinementValue/checkbox"
        },
        gapInclengthTags: {
            id: "gapInclengthTags",
            name: "Height",
            model: "*/cartridge/models/search/attributeRefinementValue/checkbox"
        },
        gapIncsleeve: {
            id: "gapIncsleeve",
            name: "Sleeve",
            model: "*/cartridge/models/search/attributeRefinementValue/checkbox"
        },
        gapIncnecklineTags: {
            id: "gapIncnecklineTags",
            name: "NeckLine",
            model: "*/cartridge/models/search/attributeRefinementValue/checkbox"
        },
        gapIncsustainabilityTags: {
            id: "gapIncsustainabilityTags",
            name: "Sustainability",
            model: "*/cartridge/models/search/attributeRefinementValue/checkbox"
        }
    },
    OAuthProviders: {
        GAP_REG_USER_AUTHENTICATION: "GapRegUserAuthentication",
        GAP_GUEST_USER_AUTHENTICATION: "GapGuestAuthentication",
        GAP_ANONYMOUS_USER_AUTHENTICATION: "GapAnonymousAuthentication"
    },
    CreditCard: {
        ERROR_CODE_CARD_LIST_EMPTY: "41"
    },
    WeekDays: {
        0:"sunday",
        1:"monday",
        2:"tuesday",
        3:"wednesday",
        4:"thursday",
        5:"friday",
        6:"saturday"
    },
    Controller: {
        Search: {
            Show: "Search-Show",
            ShowAjax: "Search-ShowAjax",
            UpdateGrid: "Search-UpdateGrid"
        }
    }
});
