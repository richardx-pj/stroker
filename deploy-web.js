#!/usr/bin/env node

// Simple deployment script for AWS S3 + CloudFront
const fs = require('fs');
const path = require('path');

console.log('🚀 5-Minute Challenge Web Deployment Setup');
console.log('==========================================\n');

// Check if web directory exists
if (!fs.existsSync('./web')) {
    console.error('❌ Web directory not found. Run this from the project root.');
    process.exit(1);
}

console.log('✅ Web app files ready for deployment\n');

console.log('📋 Deployment Instructions:');
console.log('==========================\n');

console.log('1. Install AWS CLI and configure credentials:');
console.log('   npm install -g @aws-sdk/client-s3');
console.log('   aws configure\n');

console.log('2. Create S3 bucket for static hosting:');
console.log('   aws s3 mb s3://your-5min-challenge-bucket');
console.log('   aws s3 website s3://your-5min-challenge-bucket --index-document index.html\n');

console.log('3. Upload web files:');
console.log('   aws s3 sync ./web s3://your-5min-challenge-bucket --delete\n');

console.log('4. Set public read permissions:');
console.log('   aws s3api put-bucket-policy --bucket your-5min-challenge-bucket --policy file://bucket-policy.json\n');

console.log('5. (Optional) Set up CloudFront distribution for HTTPS and global CDN\n');

// Create sample bucket policy
const bucketPolicy = {
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "PublicReadGetObject",
            "Effect": "Allow",
            "Principal": "*",
            "Action": "s3:GetObject",
            "Resource": "arn:aws:s3:::your-5min-challenge-bucket/*"
        }
    ]
};

fs.writeFileSync('./bucket-policy.json', JSON.stringify(bucketPolicy, null, 2));
console.log('✅ Created bucket-policy.json\n');

console.log('🌐 Your app will be available at:');
console.log('   http://your-5min-challenge-bucket.s3-website-us-east-1.amazonaws.com\n');

console.log('🔐 For HTTPS, set up CloudFront distribution pointing to your S3 bucket\n');

console.log('📱 Features included in web version:');
console.log('   ✅ Full desktop app functionality');
console.log('   ✅ HTML5 File API for image selection');
console.log('   ✅ Web Audio API for sound');
console.log('   ✅ PWA manifest for installation');
console.log('   ✅ Responsive design for mobile');
console.log('   ✅ Keyboard shortcuts (spacebar)');
console.log('   ✅ Same timing and state logic');

console.log('\n🎉 Web app ready for deployment!');