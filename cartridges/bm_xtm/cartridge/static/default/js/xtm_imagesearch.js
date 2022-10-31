;(function($, window, undefined) {
    const DATE_FORMAT = "YYYY-MM-DD hh:mm a";
    let $grid = $("#xtmImageSearchResults");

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
        $('#btnTranslate, .btn-clear-selection').attr("disabled", len === 0);
        $('.selected-counter').text(len);
    };

    const formatDate = (value) => {
        const date = moment(value);
        return date.isValid() ? date.format(DATE_FORMAT) : '-';
    };

    const getSelectedFilter = () => {
        return $('.xtm-menu-item.active').data('full-path');
    };

    const gridConfig = {
        ajax: true,
        post: function() {
            /* To accumulate custom parameter with the request object */
            return {
                folderName: getSelectedFilter()
            };
        },
        url: DATA_URL.data,
        formatters: {
            "lastTranslated": function(col, row) {
                return `<span>${formatDate(row.lastTranslated)}</span>`;
            },
            "name": function(col, row) {
                return `<span class="m-0" title="${row.name}">${row.name}</span>`;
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
        $grid = $("#xtmImageSearchResults").bootgrid(gridConfig)
            .on("loaded.rs.jquery.bootgrid", function() {
                /* Executes after data is loaded and rendered */

            })
            .on("selected.rs.jquery.bootgrid", function(e, selected) {
                toggleActionButtons();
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
        $('.fas', this)
            .toggleClass('fa-chevron-right')
            .toggleClass('fa-chevron-down');
        $('.list-group-item').removeClass('active');
        $(this).addClass('active');
        $grid.bootgrid('search', '');
        $grid.bootgrid('reload');
        initGrid();
        toggleActionButtons();
    });

    // SEND TO TRANSLATE
    $(document).on('click', '#btnTranslateSubmit', function(e) {
        let form = document.querySelector("#frmTranslate");
        let url = form.action;
        let $btn = $(this);
        let ids = getSelectedRows();
        var rawDateTime = $('#datetimepicker').val();
        var dueDate = '';

        if (rawDateTime.length !== 0) {
            var dateTime = moment.utc(rawDateTime).toISOString();
            var offset = moment(rawDateTime).isDST() ? '-07:00' : '-08:00';
            dueDate = dateTime.replace('Z', offset);
        }

        $btn.addClass('submitted');

        fetch(url, {
            method: 'POST',
            body: JSON.stringify({
                ids: ids,
                projectName: $('#projectName').val(),
                sourceLanguage: $('#sourceLanguage').val(),
                targetLanguages: $('#targetLanguages').val(),
                xtmTemplate: $('#xtmTemplate').val(),
                customerId: $('#xtmCustomerId').val(),
                dueDate: dueDate,
                productType: 'library'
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
        var customerId = $('#xtmCustomerId').val();
        var $selectedCustomerId = $('.local-templates');
        let url = $('#xtmCustomerId').attr('actionUrl');
        
        $('.global-templates').remove();
        $selectedCustomerId.remove();
        $selectedCustomerId.removeClass('d-none');
        $selectedCustomerId.attr('label', $("#xtmCustomerId option:selected").text());
        $('.date-picker-container').remove($('#datetimepicker'));
        $('.date-picker-container').html('<input id="datetimepicker" width="200" placeholder="yyyy-mm-dd hh:mm" />')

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

    $('.xtm-side-menu > .list-group-item:first-child').addClass('active');
    initGrid();
    $('#targetLanguages').bsMultiSelect();
    toggleActionButtons();
    $('.search-type').text('Image Search');
})(jQuery, window);
