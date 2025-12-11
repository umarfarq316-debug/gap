"use strict";

if (document.querySelector(".virtu-size-data")) {
    var virtuSizeData = document.querySelector(".virtu-size-data").value;
    var virtuSizeObj = JSON.parse(virtuSizeData);
    var produtId = document.querySelector(".virtu-size-prodId").value;


    const vsObject = {
        storeName: virtuSizeObj.store,
        env: virtuSizeObj.instanceType,
        deviceType: virtuSizeObj.deviceType,
        userId: virtuSizeObj.hashedUserId,
        product: {id: produtId, version: virtuSizeObj.prodVersion},
        page: virtuSizeObj.pageType
    };

    (function () {
        try {
            window.vs = !window.hasOwnProperty("vs") // eslint-disable-line
                ? vsObject
                : Object.assign(window.vs, vsObject);

            const { storeName, env, deviceType } = vsObject;
            const script = document.createElement("script");
            const firstScript = document.getElementsByTagName("script")[0];
            const protocol = document.location.protocol ? "https" : "http";
            
            Object.assign(script, {
                async: true,
                src: `${protocol}://integration.virtusize.com/${env}/${storeName}/${deviceType}.source.js`,
            });
            firstScript.parentNode.insertBefore(script, firstScript);
        } catch (error) {
            console.error("Error loading Virtusize script", error);
        }    
    })();
}
