"use strict";

function updatePrefecture() {
    $(".store-search-field").on("change", "[name=region]", function (e) {
        e.preventDefault();
        e.stopPropagation();
        $.spinner().start();
        $(this).trigger("search:region", this.value);
        $.ajax({
            url: this.value,
            dataType: "json",
            type: "GET",
            success: function (data) {
                var prefectureRegions = data.prefectureRegions;
                var districtSelect = document.getElementById("district");
                var storesBaseUrl = $(".get-stores").val();
                var selectElement = document.getElementById("regionSelect");

                // Get the selected <option> element
                var selectedOption = selectElement.options[selectElement.selectedIndex];

                // Get the ID of the selected <option> element
                var optionId = selectedOption.id;
                var productId = $(".prodId").val();
                // Clear existing options except the default one
                var defaultOption = districtSelect.querySelector("option[disabled]");
                districtSelect.innerHTML = "";
                districtSelect.appendChild(defaultOption);

                // Append new options
                if (prefectureRegions) {
                    prefectureRegions.forEach(region => {
                        const existingOption = Array.from(districtSelect.options).find(option => option.value === region.prefecture);
                        if (!existingOption) {
                            const option = document.createElement("option");
                            option.value = region.prefecture;
                            option.textContent = region.prefecture;
                            option.setAttribute("dataurl", `${storesBaseUrl}` + "?" + "region" + "=" + optionId + "&" + "district" + "=" + region.prefecture + "&" + "productId" + "=" + productId);
                            districtSelect.appendChild(option);
                        }
                    });
                    if ($("#district").length > 0) {
                        $("#district").removeAttr("disabled");
                        $('.stores-container').empty(); 
                        $('#district').val("");
                        $('#district').parent().removeClass("moveup-label");
                        $(".store-time , .no-store-msg").hide();
                    }
                } else if (data.noStoreMsg) {
                    $(".no-store-msg").text(data.noStoreMsg); 
                    $(".no-store-msg").show();
                    $("#district").prop('disabled', true);
                } else {
                    // NEW: normalize response
                    var bopisEnabled = data && data.bopisEnabled === true;
                    var storesPayload = data && data.stores ? data.stores : data;

                    var storesHtml = renderStores(storesPayload, bopisEnabled);
                    $('.stores-container').empty();
                    $('.stores-container').html(storesHtml);
                    $(".store-time").show();

                    if ($("header").hasClass("br")) {
                        $('#store-checkbox').prop('checked', false);
                    } else {
                        $('#store-checkbox').prop('checked', true);
                    }

                    if ($("#district").length > 0) {
                        $("#district").prop('disabled', true);
                        $("#district").parent().removeClass("moveup-label");
                    }
                    const inStockStores = Object.values(storesPayload).filter(store => store.status === 'IN_STOCK');
                    const lowStockStores = Object.values(storesPayload).filter(store => store.status === 'LOW_STOCK');
                    if (inStockStores.length === 0 && lowStockStores.length === 0) {
                        $('.no-store-msg').text('在庫ありの店舗が見つかりませんでした。');
                        $('.no-store-msg').show();
                    } else {
                        $('.no-store-msg').hide();
                    }
                }    
                $.spinner().stop();

            },
            error: function () {
                $.spinner().stop();
            },
        });
    });
}

function generateStoreHtml(store, bopisEnabled) {
    var statusText = '';
    var statusClass = '';

    switch (store.status) {
        case 'LOW_STOCK':
            statusText = '在庫残りわずか';
            statusClass = 'low-stock'
            break;
        case 'IN_STOCK':
            statusText = '在庫あり';
            statusClass = 'in-stock'
            break;
        case 'OUT_OF_STOCK':
            statusText = '在庫なし';
            statusClass = 'out-of-stock'
            break;
    }

    var bopisBadge = (bopisEnabled &&store.isBopisEnabled)
        ? "店舗受け取り可能"
        : "";

    return ` 
        <div class="accordion store ${statusClass} store-${store.ID}" id="accordionExample"  >
                <div class="accordion-item form-group">
                    <h2 class="accordion-header" id="headingOne">
                        <button class="accordion-button px-0 collapsed custom-select  svg-bg-icon-arrow-down" type="button" data-bs-toggle="collapse" data-bs-target=".collapseOne-${store.ID}" aria-expanded="false" aria-controls="collapseOne-${store.ID}">
                             ${store.name}
                        </button>
                    </h2>
                    <div class="storeGroupStatus mt-1 ${statusClass}">
                        <div class="d-flex">
                             <div class="status-icon"></div>
                            <span class="ml-2" style="padding-left: 15px;">${statusText}</span>
                        </div>
                    </div>
                    <div class="mt-2 storeClassTop ${((statusClass == "in-stock" || statusClass == "low-stock") && bopisBadge) ? "d-flex" : "d-none"}">
                        <div class="storeClassBottom"></div>
                        ${bopisBadge}
                    </div>
                    <div id="collapseOne" class="collapseOne-${store.ID} accordion-collapse collapse" aria-labelledby="headingOne" data-bs-parent="#accordionExample">
                        <div class="accordion-body px-0">
                            <div class="store-address">
                            <p>住所: </p>
                            <p>〒${store.postalCode}</p>
                            <p>${store.stateCode} ${store.city} </p>
                            <p>${store.address1} ${store.address2 ? ` ${store.address2} ` : ''}</p>
                            </div>
                            <div class="store-phone-number">
                                <p>電話番号: </p>
                               <p> ${store.phone} </p>
                            </div>
                            <p>営業時間:</p>
                            <div class="store-hours">${store.storeHours}</div>
                            <div>
                                <a class="store-map" target="_blank" href="https://maps.google.com/?daddr=${store.latitude},${store.longitude}" rel="noopener">
                                    <button type="button" class="btn get-direction">道順を調べる</button>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
    `;
}

function renderStores(stores, bopisEnabled) {
    // Convert the object into an array if it's not already
    var storesArray = Object.keys(stores).map(function(key) {
        return stores[key];
    });

    // Sort the stores array by stock status
    var statusOrder = { IN_STOCK: 1, LOW_STOCK: 2, OUT_OF_STOCK: 3 };

    storesArray.sort(function (a, b) {
        // 1) stock bucket
        var s = (statusOrder[a.status] || 99) - (statusOrder[b.status] || 99);
        if (s !== 0) return s;

        // 2) bopis first (only within same stock bucket)
        var ab = a.isBopisEnabled === true ? 1 : 0;
        var bb = b.isBopisEnabled === true ? 1 : 0;
        if (ab !== bb) return bb - ab;

        // 3) storeDisplayOrder (higher first to match)
        var ao = Number(a.storeDisplayOrder || 0);
        var bo = Number(b.storeDisplayOrder || 0);
        if (ao !== bo) return bo - ao;

        // fallback
        return String(a.ID).localeCompare(String(b.ID));
    });

    // Generate the HTML for sorted stores
    var storesHtml = "";
    for (var i = 0; i < storesArray.length; i++) {
        storesHtml += generateStoreHtml(storesArray[i], bopisEnabled);
    }

    return storesHtml;
}

function getStores() {
    $(".district-field").on("change", "[name=district]", function (e) {
        e.preventDefault();
        e.stopPropagation();
        $.spinner().start();
        const selectElement = document.getElementById("district");
        const selectedOption = selectElement.options[selectElement.selectedIndex];
        const dataurl = selectedOption.getAttribute("dataurl");
        $.ajax({
            url: dataurl,
            dataType: "json",
            type: "GET",
            success: function (data) {
                var bopisEnabled = data && data.bopisEnabled === true;
                var storeInventoryList = data && data.stores ? data.stores : data;
                if (storeInventoryList.noStoreMsg) {
                    $(".no-store-msg").text(storeInventoryList.noStoreMsg);
                    $(".store-time").hide();
                    $(".no-store-msg").show();
                } else {
                    const inStockStores = Object.values(storeInventoryList).filter(store => store.status === 'IN_STOCK');
                    const lowStockStores = Object.values(storeInventoryList).filter(store => store.status === 'LOW_STOCK');
                    $(".store-time").show();
                    if ($("header").hasClass("br")) {
                        $('#store-checkbox').prop('checked', false);
                    } else {
                        $('#store-checkbox').prop('checked', true);
                    }
                    var storesHtml = renderStores(storeInventoryList, bopisEnabled);
                    $('.stores-container').empty();
                    $(".stores-container").html(storesHtml);
                    if (inStockStores.length === 0 && lowStockStores.length === 0) {
                        $('.no-store-msg').text('在庫ありの店舗が見つかりませんでした。');
                        $('.no-store-msg').show();
                    } else {
                        $('.no-store-msg').hide();
                    }
                }
                $.spinner().stop();
            },
            error: function () {
                $.spinner().stop();
            },
        });
    });
}

function appendToUrl(url, params) {
    var newUrl = url;

    newUrl += (newUrl.indexOf("?") !== -1 ? "&" : "?") + Object.keys(params).map(function (key) {
        return key + "=" + encodeURIComponent(params[key]);
    }).join("&");

    return newUrl;
}

function getStoreInventory() {
    $("#store-checkbox").on("change", function (e) {
        if (this.checked) {
            $(".accordion.store.out-of-stock").hide();
            // $(".no-store-msg").show();
        } else {
            $(".accordion.store").show();
            // $(".no-store-msg").hide();
        }
    });
}

function updateJapanTime() {
    // Create a new Date object
    var date = new Date();

    // Use Intl.DateTimeFormat to format the date to Japan time
    var options = {
        timeZone: 'Asia/Tokyo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    };

    var formatter = new Intl.DateTimeFormat('ja-JP', options);
    var parts = formatter.formatToParts(date);

    // Extract the year, month, and day from the parts array
    var year = parts.find(part => part.type === 'year').value;
    var month = parts.find(part => part.type === 'month').value;
    var day = parts.find(part => part.type === 'day').value;
    var hour = parts.find(part => part.type === 'hour').value;
    var minute = parts.find(part => part.type === 'minute').value;
    // Format the date as YYYY/MM/DD
    var formattedDate = `${year}/${month}/${day} ${hour}:${minute}`;

    // Update the div with the current Japan time
    $('.store-date .content-asset .current-time').text(formattedDate);
}
updateJapanTime();

$('.store-search-field .custom-select').on('change', function() {
    var selectedValue = $(this).val();
     
    if (selectedValue !== null) {
        $(this).closest('.form-group').addClass('moveup-label'); // Move label up
    } else {
        $(this).closest('.form-group').removeClass('moveup-label'); // Reset label position
    }
});

module.exports = {
    updatePrefecture: updatePrefecture,
    getStores: getStores,
    getStoreInventory:getStoreInventory
};
