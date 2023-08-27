/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import styles from './ManageMedia.module.scss';
import {
    Image,
    message,
    Upload,
    Row,
    Col,
    Card,
    PageHeader,
    Spin,
    Popconfirm,
    Space,
    Divider,
    Button,
    Checkbox,
    Empty
} from 'antd';
import { InboxOutlined, UploadOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import React, { useState, useEffect } from 'react';
import { useStoreState, useStoreActions } from 'easy-peasy';
import { getGlobalUrls, fetchRequest } from '../helpers';
import Resource from '../helpers/resources';

const ManageMedia = () => {
    const loadMedia = useStoreActions(actions => actions.media.loadServerMedia);
    const api = getGlobalUrls();
    const media = useStoreState((state) => state.media.getAll());
    const addMedia = useStoreActions((actions) => actions.media.add);
    const deleteMedia = useStoreActions((actions) => actions.media.remove);

    const [showConfirmDelete, setShowConfirmDelete] = useState(false);

    const [loadingImages, setLoadingImages] = useState(false);
    const [uploading, setUploading] = useState(false);

    const [fileList, setFileList] = useState([]);

    const [manageMode, setManageMode] = useState(false);
    const [checkedList, setCheckedList] = useState([]);
    const [indeterminate, setIndeterminate] = useState(false);
    const [checkAllImages, setCheckAllImages] = useState(false);

    const { Dragger } = Upload;

    const navigate = useNavigate();

    useEffect(() => {
        setLoadingImages(true);
        loadMedia().then(() => {
            setLoadingImages(false);
        });
    }, []);

    const handleUpload = async () => {
        const formData = new FormData();
        if (fileList.length > 0) {
            fileList.forEach(img => {
                const newName = img.name.replace(/\s/g, '-');
                const imageData = new File([img?.originFileObj], img?.name, { type: img?.type });
                const renamedFile = new File([imageData], newName);
                formData.append('file', renamedFile);
            });
        }

        setUploading(true);

        const res = await fetchRequest(
            'POST',
            api?.uploadMedia,
            {},
            formData,
            { 'Content-Type': 'multipart/form-data' }
        );

        const { uploadedImages, failedToUploadImages } = res;

        if (res.success && failedToUploadImages.length === 0) {
            for (let i = 0; i < uploadedImages.length; i += 1) {
                addMedia({
                    id: uploadedImages[i].id,
                    name: uploadedImages[i].name,
                    src: uploadedImages[i].src
                });
            }
            setFileList([]);
            message.success(Resource.msg('notificationUpload', 'media', null));
            setLoadingImages(true);
            loadMedia().then(() => {
                setLoadingImages(false);
            });
            setUploading(false);
            navigate('/managemedia', { replace: true });
        } else {
            if (fileList.length > 0) {
                fileList.forEach(async image => {
                    if (failedToUploadImages.includes(image.name)) {
                        message.error(`${res.data.message} : ${image.name}`);
                    } else {
                        message.success(`${Resource.msg('notificationUpload', 'media', null)} : ${image.name}`);
                    }
                });
            }
            setLoadingImages(true);
            loadMedia().then(() => {
                setLoadingImages(false);
            });
            if (fileList.length > 0) {
                const newFileList = fileList.filter(image => {
                    return failedToUploadImages.includes(image.name);
                });
                setFileList(newFileList);
            }
            setUploading(false);
        }
    };

    const draggerProps = {
        name: 'file',
        multiple: true,
        onChange: ({ fileList: files }) => {
            setFileList([...files]);
        },
        onRemove: file => {
            const index = fileList.indexOf(file);
            const newFileList = fileList.slice();
            newFileList.splice(index, 1);
            setFileList(newFileList);
        },
        beforeUpload: file => {
            setFileList([...fileList, file]);
            return false;
        },
        fileList
    };

    const handleConfirmDelete = async () => {
        setLoadingImages(true);
        setShowConfirmDelete(false);
        const imageList = checkedList.map(id => {
            return media.find(idMedia => {
                return idMedia.id === id;
            });
        });

        const res = await fetchRequest(
            'DELETE',
            api?.deleteMedia,
            { imageList: JSON.stringify(imageList) },
            {},
            { 'Content-Type': 'application/json' }
        );

        const failedToRemoveImages = res.failedToRemoveImages;

        if (res.success && failedToRemoveImages.length === 0) {
            setLoadingImages(false);
            setManageMode(false);
            setCheckedList([]);
            setIndeterminate(false);
            setCheckAllImages(false);

            checkedList.map(id => deleteMedia({ id }));

            message.success(Resource.msg('notificationDelete', 'media', null));
            navigate('/managemedia', { replace: true });
        } else {
            if (imageList.length > 0) {
                imageList.forEach(image => {
                    if (failedToRemoveImages.includes(image.name)) {
                        message.error(`${Resource.msg('notificationDeleteFail', 'media', null)} : ${image.name}`);
                    } else {
                        message.success(`${Resource.msg('notificationDelete', 'media', null)} : ${image.name}`);
                    }
                });
            }
            setLoadingImages(true);
            loadMedia().then(() => {
                setLoadingImages(false);
            });
            setManageMode(false);
            setLoadingImages(false);
        }
    };

    const handleManageToggle = () => {
        setManageMode(!manageMode);
        setCheckedList([]);
        setIndeterminate(false);
        setCheckAllImages(false);
    };

    const handleImageSelect = list => {
        setCheckedList(list);
        setIndeterminate(!!list.length && list.length < media.map(({ id }) => id).length);
        setCheckAllImages(list.length === media.map(({ id }) => id).length);
    };

    const handleAllImageCheck = e => {
        setCheckedList(e.target.checked ? media.map(({ id }) => id) : []);
        setIndeterminate(false);
        setCheckAllImages(e.target.checked);
    };

    const renderGallery = () => media.map((record) => (
        <span className="thumbnail" key={record.id}>
            <Image width={200} height={200} className={styles.image} src={record.src} />
        </span>
    ));

    return (
        <>
            <Row align="middle" justify="space-between">
                <Col>
                    <PageHeader
                        className={styles.header}
                        onBack={() => navigate('/', { replace: true })}
                        title={Resource.msg('pageTitle', 'media', null)}
                    />
                </Col>
                <Col>
                    <Space size="large">
                        {manageMode && media.length > 0 && (
                            <>
                                <Checkbox indeterminate={indeterminate} onChange={handleAllImageCheck} checked={checkAllImages}>
                                    {Resource.msg('ctaSelectAllImages', 'global', null)}
                                </Checkbox>
                                <Divider type="vertical" />
                                <Button type="default" onClick={handleManageToggle}>
                                    {Resource.msg('ctaCancel', 'global', null)}
                                </Button>
                                <Popconfirm
                                    title={Resource.msg('confirmationDelete', 'media', null)}
                                    onConfirm={handleConfirmDelete}
                                    onCancel={() => setShowConfirmDelete(false)}
                                    open={showConfirmDelete}
                                    okText={Resource.msg('ctaYes', 'global', null)}
                                    cancelText={Resource.msg('ctaNo', 'global', null)}
                                    placement="bottomRight"
                                >
                                    <Button
                                        type="primary"
                                        disabled={checkedList.length <= 0}
                                        onClick={() => setShowConfirmDelete(true)}
                                    >
                                        {Resource.msg('ctaDelete', 'global', null)}
                                    </Button>
                                </Popconfirm>
                            </>
                        )}
                        {!manageMode && media?.length > 0 && (
                            <Button type="primary" onClick={handleManageToggle}>
                                {Resource.msg('ctaManage', 'global', null)}
                            </Button>
                        )}
                    </Space>
                </Col>
            </Row>
            <Row gutter={32}>
                <Col className="gutter-row" span={8}>
                    <Card>
                        <Spin tip={Resource.msg('loading', 'global', null)} spinning={uploading}>
                            <Dragger
                                {...draggerProps}
                                listType="picture"
                                accept=".jpg,.jpeg,.gif,.png,.svg"
                                showUploadList={{ showRemoveIcon: true }}
                                className={styles.dragger__area}
                            >
                                <p className="ant-upload-drag-icon">
                                    <InboxOutlined />
                                </p>
                                <p className="ant-upload-text">
                                    {Resource.msg('uploadText', 'media', null)}
                                </p>
                                <p className="ant-upload-hint">
                                    {Resource.msg('uploadHint', 'media', null)}
                                </p>
                            </Dragger>

                            <Button
                                type="primary"
                                onClick={handleUpload}
                                disabled={fileList.length === 0}
                                loading={uploading}
                                className={styles.dragger__button}
                            >
                                {Resource.msg(uploading ? 'ctaUploading' : 'ctaStartUpload', 'global', null)}
                                <UploadOutlined />
                            </Button>
                        </Spin>
                    </Card>
                </Col>
                <Col className="gutter-row" span={16}>
                    <Card>
                        <Spin tip={Resource.msg('loading', 'global', null)} spinning={loadingImages}>
                            {media?.length ? renderGallery() : <Empty />}
                            {manageMode && media.length > 0 && (
                                <Checkbox.Group
                                    className={styles.checkboxOverlay}
                                    options={media.map(({ id }) => id)}
                                    value={checkedList}
                                    onChange={handleImageSelect}
                                />
                            )}
                        </Spin>
                    </Card>
                </Col>
            </Row>
        </>
    );
};

export default ManageMedia;
