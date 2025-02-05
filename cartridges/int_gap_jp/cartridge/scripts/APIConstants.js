"use strict";

module.exports = {
    // service names
    OAUTH_TOKEN_SERVICE: "gaptech.credentials.https.post",
    OAUTH_USER_INFO_SERVICE: "gaptech.profile.customers.all",
    OAUTH_USER_DEL_SERVICE: "gaptech.profile.delete.post",
    ORDER_NUMBER_SERVICE: "gaptech.orders.https.all",
    CC_TOKEN_SERVICE: "gaptech.vault.vaultid.post",
    AVS_SERVICE: "gaptech.avs.https.post",
    CC_AUTH_FRAUD_SERVICE: "gaptech.cc.auth.fraud.post",
    ADDRESS_GET_SERVICE: "gaptech.address.https.get",
    ADDRESSES_GET_SERVICE: "gaptech.addresses.https.get",
    ADDRESS_POST_SERVICE: "gaptech.address.https.post",
    ADDRESS_UPDATE_SERVICE: "gaptech.address.https.update",
    ADDRESS_DELETE_SERVICE: "gaptech.address.https.delete",
    GET_CUSTOMER_FRAUD_STATUS_SERVICE: "gaptech.customer.fraud.status.get",
    VERTEX_SERVICE: "gaptech.vertex.post.taxes",
    CUSTOMER_GET_SERVICE: "gaptech.profile.customers.all",
    CUSTOMER_POST_SERVICE: "gaptech.profile.customers.post",
    PLACE_ORDER_SERVICE: "gaptech.place.order.post",
    CC_CANCEL_AUTH_SERVICE: "gaptech.cc.cancel.auth.post",
    CC_SAVE_SERVICE: "gaptech.profile.cards.all.post",
    CUSTOMER_CREDENTIALS: "gaptech.profile.customer.credentials",
    ORDER_HISTORY_SERVICE: "gaptech.order.history.post",
    ORDER_DETAILS_SERVICE: "gaptech.order.details.post",
    PAYMENT_TRANSACTIONS_SERVICE: "gaptech.payment.transactions.all",
    APPLEPAY_DECRYPT_TOKEN_SERVICE: "gaptech.applepay.decrypt.token",
    CUSTOMER_NOTIFICATION_SERVICE: "gaptech.customer.notification.all",
    BLUEFIN_PAYMENT_TOKEN_SERVICE: "gaptech.bluefin.token.post",
    CRM_PROFILE_SERVICE: "gaptech.crm.https.all",
    STORE_INVENTORY_GET_SERVICE: "gaptech.store.inventory.https.get",

    // endpoints
    OAUTH_TOKEN_SERVICE_ENDPOINT: "/token",
    ORDER_NUMBER_ENDPOINT: "/order-numbers",
    AVS_SERVICE_ENDPOINT: "/validate",
    ADDRESS_SERVICE_ENDPOINT: "/addresses",
    CUSTOMER_FRAUD_ENDPOINT: "/fraud-status",
    CREDIT_CARDS_SERVICE_ENDPOINT: "/credit-cards",
    PAYMENT_TRANSACTION_SEARCH_ENDPOINT: "auth/search",
    REVOKE_TOKEN_SERVICE_ENDPOINT: "/revoke_token",
    PASSWORD_RESET_EMAIL_ENDPOINT: "password-reset-link",
    PASSWORD_RESET_VALIDATION_ENDPOINT: "validate?prl=",
    PASSWORD_RESET_SAVE_ENDPOINT:"passwd",
    CUSTOMER_NOTIFICATIONS_ENDPOINT: "/message",
    CUSTOMER_ANONYMOUS_TOKEN_ENDPOINT: "/authorize",
    CREDIT_CARD_VAULT_IDS_ENDPOINT: "/vault-ids",
    CREDIT_CARD_BLUEFIN_VAULT_IDS_ENDPOINT: "/token-entries/search",
    BLUEFIN_TOKEN_READ_ENDPOINT: "/api/tokenization/read",
    STORE_INVENTORY_ENDPOINT: "/catalog_inventory_statuses/v2/store_sku_statuses?market=JP",

    // headers
    OAUTH_TOKEN_GRANT_TYPE: "authorization_code",
    OAUTH_REFRESH_TOKEN_GRANT_TYPE: "refresh_token",
    OAUTH_TOKEN_APP_NAME: "SFCCGapJP",

    //HTTP Methods
    HTTPMethodGET: "GET",
    HTTPMethodPATCH: "PATCH",
    HTTPMethodPOST: "POST",
    HTTPMethodDELETE: "DELETE",

    // content-types
    CONTENT_TYPE_URLENCODED: "application/x-www-form-urlencoded",
    CONTENT_TYPE_JSON: "application/json",
    CONTENT_TYPE_XML: "application/xml",
    CONTENT_TYPE_MULTIPART: "multipart/form-data",
    CONTENT_TYPE_TEXT: "text/plain",
    CONTENT_TYPE_HTML: "text/html",
    STORE_CONTENT_TYPE_JSON: "application/vnd.snake+json",

    RESULTCODES: {
        AUTHORISED: 'ACCEPT',
        DECLINED: 'Declined',
        CHALLENGESHOPPER: 'ChallengeShopper',
        ERROR: 'Error',
        IDENTIFYSHOPPER: 'IdentifyShopper',
        PENDING: 'Pending',
        RECEIVED: 'Received',
        REFUSED: 'Refused'
    },
};
