const mongoose = require('mongoose');
const { GridFSBucket } = require('mongodb');

let gfs;

// Initialize GridFS
const initGridFS = () => {
  const conn = mongoose.connection;
  gfs = new GridFSBucket(conn.db, {
    bucketName: 'videos'
  });
  return gfs;
};

// Get GridFS instance
const getGridFS = () => {
  if (!gfs) {
    return initGridFS();
  }
  return gfs;
};

// Store video buffer in GridFS
const storeVideo = (buffer, filename, metadata = {}) => {
  return new Promise((resolve, reject) => {
    const gridfs = getGridFS();
    
    const uploadStream = gridfs.openUploadStream(filename, {
      metadata: {
        ...metadata,
        uploadDate: new Date(),
        contentType: metadata.mimetype || 'video/mp4'
      }
    });

    uploadStream.end(buffer);

    uploadStream.on('error', (error) => {
      reject(error);
    });

    uploadStream.on('finish', () => {
      resolve({
        fileId: uploadStream.id,
        filename: filename,
        size: buffer.length,
        uploadDate: new Date()
      });
    });
  });
};

// Retrieve video from GridFS
const getVideo = (fileId) => {
  return new Promise((resolve, reject) => {
    const gridfs = getGridFS();
    
    try {
      const downloadStream = gridfs.openDownloadStream(new mongoose.Types.ObjectId(fileId));
      const chunks = [];
      
      downloadStream.on('data', (chunk) => {
        chunks.push(chunk);
      });
      
      downloadStream.on('end', () => {
        const buffer = Buffer.concat(chunks);
        resolve(buffer);
      });
      
      downloadStream.on('error', (error) => {
        reject(error);
      });
    } catch (error) {
      reject(error);
    }
  });
};

// Delete video from GridFS
const deleteVideo = (fileId) => {
  return new Promise((resolve, reject) => {
    const gridfs = getGridFS();
    
    gridfs.delete(new mongoose.Types.ObjectId(fileId), (error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
};

// Get video metadata
const getVideoMetadata = async (fileId) => {
  const gridfs = getGridFS();
  
  try {
    const files = await gridfs.find({ _id: new mongoose.Types.ObjectId(fileId) }).toArray();
    return files[0] || null;
  } catch (error) {
    throw error;
  }
};

module.exports = {
  initGridFS,
  storeVideo,
  getVideo,
  deleteVideo,
  getVideoMetadata
};
