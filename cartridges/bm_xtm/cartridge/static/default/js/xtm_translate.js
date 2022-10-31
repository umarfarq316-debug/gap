;(function($, window, undefined) {
    const DATE_FORMAT = "YYYY-MM-DD hh:mm a";
    let $grid = $("#xtmSearchResults");
    let slotConfigs = {};

    if ($grid.length === 0) {
        return;
    }

    if (window.warning) {
        $('#toastError')
            .toast('show')
            .find('.toast-body')
            .html(window.warning);
    }

    const handleError = (error) => {
        const errMsg = error || 'An error has occurred.';
        $('#toastError')
            .toast('show')
            .find('.toast-body')
            .html(errMsg);
        $('#translateModal').modal('hide');
    };

    const status = (response) => {
        if (response.status === 'success' || response.success) {
            return Promise.resolve(response);
        } else {
            return Promise.reject(new Error(response.errMsg));
        }
    };

    const getSelectedRows = () => {
        return $grid.bootgrid('getSelectedRows');
    };

    const toggleActionButtons = () => {
        const len = getSelectedRows().length;
        const isProduct = $('.xtm-menu-item.active').data('search') === 'product';
        $('#btnTranslate, .btn-clear-selection').attr("disabled", len === 0);
        $('#btnNeverTranslate, #btnAlwaysTranslate').attr("disabled", len === 0 || !isProduct);
        $('.selected-counter').text(len);
    };

    const formatDate = (value) => {
        const date = moment(value);
        return date.isValid() ? date.format(DATE_FORMAT) : '-';
    };

    const getSelectedFilter = () => $('.xtm-menu-item.active').data('search');

    const toggleAuto = (ids, state) => {
        return fetch(DATA_URL.auto, {
            headers: { "Content-Type": "application/json; charset=utf-8" },
            method: 'POST',
            body: JSON.stringify({
                ids: ids,
                action: state,
                productType: getSelectedFilter()
            })
        })
        .then(res => res.json())
        .then(status)
        .then(res => {
            $grid.bootgrid('reload');
        })
        .catch(handleError);
    };

    const gridConfig = {
        ajax: true,
        post: function() {
            /* To accumulate custom parameter with the request object */
            return {
                type: getSelectedFilter()
            };
        },
        url: DATA_URL.data,
        formatters: {
        	"id": function(col, row) {
                return `<span class="m-0" title="${row.id}">${row.id}</span>`;
            },
            "name": function(col, row) {
                return `<span class="m-0" title="${row.name}">${row.name}</span>`;
            },
            "alwaysTranslate": function(col, row) {
                return row.alwaysTranslate
                ? `<span class="text-success">Yes</span>`
                : `<span class="text-danger">No</span>`;
            },
            "lastTranslated": function(col, row) {
                let lastTranslated = row.lastTranslated ? formatDate(row.lastTranslated) : '-';
                return `<span>${lastTranslated}</span>`;
            },
            "commands": function(column, row) {
                return `
                    <button type="button"
                        class="btn btn-sm btn-outline-dark mr-1 command command-auto ld-over"
                        data-action="auto"
                        data-row-id="${row.id}"
                        data-always-translate="${row.alwaysTranslate}"
                        data-toggle="button"
                        aria-pressed="false"
                        autocomplete="off"
                        >
                        <i class="fa fa-recycle"></i>
                        <div class="ld ld-ring ld-spin"></div>
                    </button>

                    <a href="${row.product_url}" target="_blank" class="btn btn-sm btn-outline-dark mr-1 text-dark">
                        <i class="fa fa-eye"></i>
                    </a>
                `;
            },
        },
        converters: {
            datetime: {
                from: value => value,
                to: formatDate
            }
        },
        selection: true,
        multiSelect: true,
        rowSelect: true,
        keepSelection: true,
    };

    const initGrid = () => {
        $grid = $("#xtmSearchResults").bootgrid(gridConfig)
            .on("loaded.rs.jquery.bootgrid", function() {
                /* Executes after data is loaded and rendered */
                $grid.find(".command-auto").on("click", function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    let $btn = $(this);

                    $btn.addClass('running');
                    toggleAuto([$btn.data('row-id')], !$btn.data('always-translate'))
                        .then(() => { $btn.removeClass('running'); });
                });
            })
            .on("selected.rs.jquery.bootgrid", function(e, selected) {
                toggleActionButtons();
                selected.forEach(row => { slotConfigs[row.id] = row });
            })
            .on("deselected.rs.jquery.bootgrid", function(e, deselectd) {
                toggleActionButtons();
            });
    };

    /* =======
     * EVENTS
     * ======= */

    // Clear selection
    $(document).on('click', '.btn-clear-selection', () => $grid.bootgrid('deselect', getSelectedRows()));

    // CATEGORY filter
    $(document).on('click', '.xtm-side-menu .xtm-menu-item', function(e) {
        const isProduct = $(this).data('search') === 'product';
        const isSlot = $(this).data('search') === 'contentSlot';
        const isContent = $(this).data('search') === 'contentAsset';
        e.preventDefault();
        $grid.bootgrid('deselect', getSelectedRows());
        $grid.bootgrid("destroy");

        $('[data-column-id="alwaysTranslate"]').data('visible', isProduct);
        $('[data-column-id="commands"]').data('visible', isProduct);
        $('[data-column-id="slotId"]').data('visible', isSlot);

        initGrid();
        toggleActionButtons();
        $('.search-type').text($(this).text());

        if (isContent) {
            var $tip = '<p class="text-secondary m-0 mt-1 ml-1" style="">Tip: Search supports comma separated search only by ID.</p>';
            $('.header-col').append($($tip));
            $('.search-field').attr('placeholder', 'Search ID');
        }
    });

    // ALWAYS TRANSLATE
    $(document).on('click', '#btnAlwaysTranslate', function(e) {
        // Mark rows as Always Translate
        toggleAuto(getSelectedRows(), true);
    });

    // NEVER TRANSLATE
    $(document).on('click', '#btnNeverTranslate', function(e) {
        // Mark rows as Naver Translate
        toggleAuto(getSelectedRows(), false);
    });

    // SEND TO TRANSLATE
    $(document).on('click', '#btnTranslateSubmit', function(e) {
        const isSlot = $('.xtm-menu-item.active').data('search') === 'contentSlot';
        let form = document.querySelector("#frmTranslate");
        let url = form.action;
        let $btn = $(this);
        let ids = getSelectedRows();

        $btn.addClass('submitted');

        if (isSlot) {
            ids = ids.map(id => slotConfigs[id]);
        }

        var rawDateTime = $('#datetimepicker').val();
        var dueDate = '';
        if (rawDateTime.length !== 0) {
            var dateTime = moment.utc(rawDateTime).toISOString();
            var offset = moment(rawDateTime).isDST() ? '-07:00' : '-08:00';
            dueDate = dateTime.replace('Z', offset);
        }

        fetch(url, {
            method: 'POST',
            body: JSON.stringify({
                ids: ids,
                productType: getSelectedFilter(),
                projectName: $('#projectName').val(),
                sourceLanguage: $('#sourceLanguage').val(),
                targetLanguages: $('#targetLanguages').val(),
                xtmTemplate: $('#xtmTemplate').val(),
                customerId: $('#xtmCustomerId').val(),
                dueDate: dueDate
            }),
        })
        .then(res => res.json())
        .then(status)
        .then(res => {
            $grid.bootgrid('deselect', getSelectedRows());
            $grid.bootgrid('reload');
            $('#toastSuccess').toast('show');
            $('#translateModal').modal('hide');
            $btn.removeClass('submitted');
            $('#datetimepicker').remove();
        })
        .catch(err => {
            $btn.removeClass('submitted');
            handleError(err);
        });
    });

    function buildTemplateOptions(array, type = "Global" ? "Global" : xtmCustomerName, defaultTemplate) {
        for (var i = 0; i < array.length; i++) {
            var template = array[i];
            var selected = defaultTemplate == template.id ? 'selected ' : ' ';
            var className = type === "Global" ? "global-templates" : "local-templates";
            if (i === 0) {
                $('#xtmTemplate').append('<optgroup label="'+ type +'" class="'+ className +'"></optgroup>');
            }

            $('.'+ className +'').append('<option '+ selected +'value =' + template.id +'>'+template.name+'</option>');
        }
    }

    function checkTemplateResponse(localTemplates, globalTemplates, defaultTemplate, xtmCustomerName) {
        if (globalTemplates) {
            buildTemplateOptions(globalTemplates, 'Global', defaultTemplate);
        }
        if (localTemplates) {
            buildTemplateOptions(localTemplates, xtmCustomerName, defaultTemplate);
            if (localTemplates.length === 0) {
                $('.local-templates').toggle();
            }
        }
    }

    // On Translation modal show
    $(document).on('show.bs.modal', '#translateModal', function(e) {
        $('#projectName').val('');
        $('#targetLanguages').bsMultiSelect('Dispose');
        $('#targetLanguages').val([]);
        $('#targetLanguages').bsMultiSelect();
        $('.date-picker-container').remove($('#datetimepicker'));
        $('.date-picker-container').html('<input id="datetimepicker" width="200" placeholder="YYYY-MM-DD HH:mm" />');

        let url = $('#xtmCustomerId').attr('actionUrl');
        var customerId = $('#xtmCustomerId').val();
        var $selectedCustomerId = $('.local-templates');

        $('#datetimepicker').datetimepicker({
            uiLibrary: 'bootstrap4',
            format: 'yyyy-mm-dd HH:MM',
            footer: true,
            showTimezone: true,
            value: moment().hours(16).minutes(30).seconds(0).format('YYYY-MM-DD HH:mm'),
            datepicker: {
                minDate: new Date()
            }
        });

        $('.global-templates').remove();
        $('.local-templates').remove();
        $selectedCustomerId.removeClass('d-none');
        $selectedCustomerId.attr('label', $("#xtmCustomerId option:selected").text());
        
        $.ajax({
            url: url,
            type: 'post',
            data: {
                    id: customerId,
                    xtmCustomerName: $('#xtmCustomerId').children("option:selected").text()
                },
                success: function(data) {
                    var localTemplates = data.requestedTemplates?  JSON.parse(data.requestedTemplates.response) : null;
                    var globalTemplates = data.globalTemplates ? JSON.parse(data.globalTemplates.response) : null;
                    var defaultTemplate = data.requestedTemplates ? data.requestedTemplates.defaultTemplate : null;
                    
                    checkTemplateResponse(localTemplates, globalTemplates, defaultTemplate, data.xtmCustomerName);
            }
        });

    });

    // hide datetimepicker if modal is closed 
    $(document).on('hide.bs.modal', '#translateModal', function(e) {
        $('#datetimepicker').datetimepicker().close();
    });
    
    $('#xtmCustomerId').on('change', function() {
        let url = $(this).attr('actionUrl');
        var customerId = $("#xtmCustomerId option:selected").val();
        var $selectedCustomerId = $('.local-templates');
        $selectedCustomerId.removeClass('d-none');
        $selectedCustomerId.attr('label', $("#xtmCustomerId option:selected").text());
        $selectedCustomerId.remove();
        $('.global-templates').remove();

        $.ajax({
            url: url,
            type: 'post',
            data: {
                id: customerId,
                xtmCustomerName: $(this).children("option:selected").text()
            },
            success: function(data) {
                var localTemplates = data.requestedTemplates?  JSON.parse(data.requestedTemplates.response) : null;
                var globalTemplates = data.globalTemplates ? JSON.parse(data.globalTemplates.response) : null;
                var defaultTemplate = data.requestedTemplates ? data.requestedTemplates.defaultTemplate : null;
                
                checkTemplateResponse(localTemplates, globalTemplates, defaultTemplate, data.xtmCustomerName);
            }
        });
    });

    /* =======
    *  INITS
    *  ======= */
    initGrid();
    $('#targetLanguages').bsMultiSelect();
    toggleActionButtons();
})(jQuery, window);
