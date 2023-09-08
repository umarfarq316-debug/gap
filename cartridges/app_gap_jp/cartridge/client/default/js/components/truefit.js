"use strict";

module.exports = { function() {
    var TLA, activeInstance;
    var activeBrandName = document.querySelector(".activeBrandID").value;
    var isProduction = document.querySelector(".isProduction").value;
    if (isProduction == true) {
        activeInstance = "prod";
    } else {
        activeInstance = "staging";
    }
    if (activeBrandName == "gap") {
        TLA = "gap";
    } else {
        TLA = "ban";
    }
    (function (r, e, o) {
        var w=window, d=document, t, s, x;
        w.tfcapi=t=w.tfcapi||function(){t.q=t.q||[]; t.q.push(arguments);};
        t('init', {storeKey: r, environment: e, ...o});
        x=d.getElementsByTagName('script')[0];
        s=d.createElement('script');
        s.type='text/javascript';s.async=true;
        s.src='https://'+r+'-cdn'+(e==='dev'||e==='staging'?'.'+e:'')+ '.truefitcorp.com/fitrec/'+r+'/js/tf-integration.js';
        x.parentNode.insertBefore(s,x);
        // Don't change anything above this line
    })(TLA, activeInstance, {autoCalculate:true});
}
};
