"use strict";

window["_fs_host"] = "fullstory.com";
window["_fs_script"] = "edge.fullstory.com/s/fs.js";
var obj = document.querySelector(".settings-data").value;
var org_Id_Obj = JSON.parse(obj);
window["_fs_org"] = org_Id_Obj.org_id;
window["_fs_namespace"] = "FS";

/*Samples a current user. If the user is randomly sampled, a cookie will be set on the user's browser.
Subsequent invocations will return the previously stored cookie value. Note this approach
is subject to being cleared by user cache, vendor cookie limitations, etc.
@param rate Whole number between 0 and 100 that indicates the sample rate; defaults to `10` (i.e 10%)
@param days Number of days until the user is re-sampled; defaults to `30` days
@returns true if the user should be sampled
*/

(function () {    
    function sampleCookie() {
        var rate = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 10;
        var days = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : 30;
        var cookieName = "_fs_sample_user";
        // the sample function has successfully run previously
        // NOTE simply checking the cookie name makes testing difficult; hence, check expected key:value pairs
        try {
        // sample if and only if the sample flag has been set to true
            if (document.cookie.indexOf(cookieName + "=true") > -1 || document.cookie.indexOf(cookieName + "=false") > -1) {
                return document.cookie.indexOf(cookieName + "=true") > -1;
            } else {
            // decide if the user should be sampled and store the result
                var shouldSample = Math.random() < rate / 100;
                // calculate the expiration date of the cookie
                var date = new Date();
                date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
                // store the cookie
                document.cookie = cookieName + "=" + shouldSample + "; expires=" + date.toGMTString() + "; path=/";
                return shouldSample;
            }
        } catch (err) {
            console.error("FullStory not loaded, unable to sample user");
            // default to not sampling the user to prevent errors from over-sampling
            return false;
        }
    }

    var rate = 30;
    var days = 90;
    if (sampleCookie(rate, days)) {
        console.log((function (m, n, e, t, l, o, g, y) { 
            if (e in m) {if (m.console && m.console.log) { m.console.log("FullStory namespace conflict. Please set window[\"_fs_namespace\"].");} return;}
            g=m[e]=function (a, b, s) {g.q?g.q.push([a, b, s]):g._api(a, b, s);};g.q=[];
            // eslint-disable-next-line no-undef
            o=n.createElement(t);o.async=1;o.crossOrigin="anonymous";o.src="https://"+_fs_script;
            y=n.getElementsByTagName(t)[0];y.parentNode.insertBefore(o, y);
            g.identify=function (i, v, s) {g(l, {uid:i}, s);if (v)g(l, v, s);};g.setUserVars=function (v, s) {g(l, v, s);};g.event=function (i, v, s) {g("event", {n:i, p:v}, s);};
            g.anonymize=function () {g.identify(!!0);};
            g.shutdown=function () {g("rec", !1);};g.restart=function () {g("rec", !0);};
            g.log = function (a, b) {g("log", [a, b]);};
            g.consent=function (a) {g("consent", !arguments.length||a);};
            g.identifyAccount=function (i, v) {o="account";v=v||{};v.acctId=i;g(o, v);};
            g.clearUserCookie=function () {};
            g.setVars=function (n, p) {g("setVars", [n, p]);};
            g._w={};y="XMLHttpRequest";g._w[y]=m[y];y="fetch";g._w[y]=m[y];
            if (m[y])m[y]=function () {return g._w[y].apply(this, arguments);};
            g._v="1.3.0";
        })(window, document, window["_fs_namespace"], "script", "user")
        );
    }
}());
