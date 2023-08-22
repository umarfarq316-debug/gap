
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import {
    Col,
    Row,
    Button,
    Card,
    Modal,
    Upload,
    Image,
    Form,
    Input,
    message,
    Popconfirm
} from 'antd';
import { InboxOutlined, DeleteOutlined, PlusOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons';
import React, { useState } from 'react';
import styles from './FeaturedMedia.module.scss';
import Resource from '../helpers/resources';

/**
 * FeaturedMedia component
 * @param {Object} api - api object
 * @param {Object} media - media object
 * @param {Function} loadMedia - loadMedia function
 * @param {string} featuredMedia - featuredMedia url
 * @param {Function} setFeaturedMedia - setFeaturedMedia function
 * @returns {JSX.Element} - FeaturedMedia component
 */
function FeaturedMedia({ api, media, loadMedia, featuredMedia, setFeaturedMedia }) {
    const [imageModal, setImageModal] = useState(false);
    const { Dragger } = Upload;
    const [mediaUrl, setMediaUrl] = useState('');

    const draggerConfig = {
        name: 'file',
        multiple: false,
        action: api?.uploadMedia,
        accept: 'image/png, image/jpeg',
        showUploadList: false,
        onChange(info) {
            const { status } = info.file;
            if (status === 'done') {
                loadMedia();
                message.success(`${info.file.name} ${Resource.msg('notificationUpload', 'media', null)}`);
            } else if (status === 'error') {
                message.error(`${info.file.name} ${Resource.msg('notificationUploadFail', 'media', null)}`);
            }
        }
    };

    const handleMediaUrlChange = (e) => {
        setMediaUrl(e.target.value);
    };

    const handleFeaturedMediaChange = (src) => {
        setFeaturedMedia(src);
        setImageModal(false);
    };

    return (
        <>
            {!featuredMedia
                ? <Button
                    type="default"
                    onClick={() => setImageModal(true)}
                    className={styles.selectImageButton}
                >
                    <PlusOutlined />
                    {Resource.msg('selectImage', 'media', null)}
                </Button>
                : <Card>
                    <Image
                        className={styles.featuredMediaIcon}
                        src={featuredMedia}
                    />
                    <Popconfirm
                        title={Resource.msg('notificationImageRemoveCheck', 'media', null)}
                        onConfirm={() => handleFeaturedMediaChange('')}
                        okText={<CheckOutlined />}
                        cancelText={<CloseOutlined />}
                    >
                        <DeleteOutlined
                            className={styles.removeCurrentFeaturedMedia}
                        />
                    </Popconfirm>

                </Card>
            }
            <Modal
                title={Resource.msg('selectImage', 'media', null)}
                centered
                open={imageModal}
                onCancel={() => setImageModal(false)}
                footer={null}
                className={styles.imageModal}
            >
                <Row>
                    <Col
                        span={16}
                        className={styles.draggerStyle}
                    >
                        <Dragger
                            {...draggerConfig}
                            className={styles.dragDropArea}
                        >
                            <p className="ant-upload-drag-icon">
                                <InboxOutlined />
                            </p>
                            <p className="ant-upload-text">{Resource.msg('uploadText', 'media', null)}</p>
                        </Dragger>
                    </Col>
                    <Col span={8}>
                        <Row className={styles.rightBar}>
                            <Col className={styles.urlInputField}>
                                <Form.Item
                                    name="url"
                                    rules={[
                                        { required: !featuredMedia && mediaUrl },
                                        { type: 'url', warningOnly: true },
                                        { type: 'string', min: 6 }
                                    ]}
                                >
                                    <Input
                                        value={mediaUrl}
                                        onChange={handleMediaUrlChange}
                                        placeholder={Resource.msg('imageUrlPlaceholder', 'media', null)}
                                    />
                                </Form.Item>
                                <Form.Item>
                                    <Button
                                        type="primary"
                                        onClick={() => handleFeaturedMediaChange(mediaUrl)}
                                    >
                                        {Resource.msg('addImage', 'media', null)}
                                    </Button>
                                </Form.Item>
                            </Col>
                            <Col className={styles.featuredMediaList}>
                                {
                                    media.map((record) =>
                                        <span className={styles.thumbnail} key={record.id}>
                                            <Image
                                                src={record.src}
                                                preview={false}
                                                onClick={() => handleFeaturedMediaChange(record.src)}
                                            />
                                        </span>
                                    )
                                }
                            </Col>
                        </Row>
                    </Col>
                </Row>
            </Modal>
        </>
    );
}

export default FeaturedMedia;
