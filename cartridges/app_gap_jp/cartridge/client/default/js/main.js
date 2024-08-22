window.jQuery = window.$ = require("jquery");
var processInclude = require("base/util");

$(document).ready(function () { // eslint-disable-line no-undef
    processInclude(require("./util/functions"));
    processInclude(require("base/einsteinCarousel"));
    processInclude(require("base/components/menu"));
    processInclude(require("base/components/cookie"));
    processInclude(require("./components/consentTracking"));
    processInclude(require("./components/clientSideValidation"));
    processInclude(require("./components/search"));
    processInclude(require("base/components/footer"));
    processInclude(require("./components/miniCart"));
    processInclude(require("base/components/collapsibleItem"));
    processInclude(require("base/components/countrySelector"));
    processInclude(require("./components/header"));
    processInclude(require("./components/footer"));
    processInclude(require("./components/heroBanner"));
    processInclude(require("./footer/promoDrawer"));
    processInclude(require("./components/video"));
    processInclude(require("./components/addressBook"));
    processInclude(require("./components/address"));
    processInclude(require("./components/lazyload"));
    processInclude(require("./components/carousel"));
    processInclude(require("./checkout/customer"));
    processInclude(require("./analytics/tealium"));
    processInclude(require("./product/wishlistHeart"));
    processInclude(require("./wishlist/wishlist"));
    processInclude(require("./product/sizeguide"));
    processInclude(require("./thirdParty/wcdlazyLoad"));
    processInclude(require("./thirdParty/brscrollTo"));
    processInclude(require("./thirdParty/gapscrollTo"));
    processInclude(require("./product/quickView"));
    processInclude(require("./product/shopLook"));
});

require("./util/global");
require("./thirdParty/bootstrap");
require("base/components/spinner");
