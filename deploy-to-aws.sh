#!/bin/bash

# 5-Minute Challenge AWS Deployment Script
echo "🚀 Deploying 5-Minute Challenge to AWS S3 + CloudFront"
echo "======================================================"

# Configuration - UPDATE THESE VALUES
BUCKET_NAME="5min-challenge-app-$(date +%s)"  # Unique bucket name
REGION="us-east-1"
PROFILE="default"  # Your AWS CLI profile

echo "📋 Configuration:"
echo "   Bucket: $BUCKET_NAME"
echo "   Region: $REGION"
echo "   Profile: $PROFILE"
echo ""

# Check if AWS CLI is installed
if ! command -v aws &> /dev/null; then
    echo "❌ AWS CLI not found. Please install it first:"
    echo "   https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html"
    exit 1
fi

# Check if web directory exists
if [ ! -d "web" ]; then
    echo "❌ Web directory not found. Run this from the project root."
    exit 1
fi

echo "1️⃣ Creating S3 bucket..."
aws s3 mb s3://$BUCKET_NAME --region $REGION --profile $PROFILE

if [ $? -ne 0 ]; then
    echo "❌ Failed to create bucket. It might already exist or you need different permissions."
    exit 1
fi

echo "2️⃣ Enabling static website hosting..."
aws s3 website s3://$BUCKET_NAME \
    --index-document index.html \
    --error-document index.html \
    --profile $PROFILE

echo "3️⃣ Setting bucket policy for public access..."
cat > /tmp/bucket-policy.json << EOF
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "PublicReadGetObject",
            "Effect": "Allow",
            "Principal": "*",
            "Action": "s3:GetObject",
            "Resource": "arn:aws:s3:::$BUCKET_NAME/*"
        }
    ]
}
EOF

aws s3api put-bucket-policy \
    --bucket $BUCKET_NAME \
    --policy file:///tmp/bucket-policy.json \
    --profile $PROFILE

echo "4️⃣ Uploading web files..."
aws s3 sync ./web s3://$BUCKET_NAME \
    --delete \
    --cache-control "max-age=86400" \
    --profile $PROFILE

echo "5️⃣ Setting content types..."
aws s3 cp s3://$BUCKET_NAME/web-app.js s3://$BUCKET_NAME/web-app.js \
    --content-type "application/javascript" \
    --metadata-directive REPLACE \
    --profile $PROFILE

aws s3 cp s3://$BUCKET_NAME/styles.css s3://$BUCKET_NAME/styles.css \
    --content-type "text/css" \
    --metadata-directive REPLACE \
    --profile $PROFILE

aws s3 cp s3://$BUCKET_NAME/manifest.json s3://$BUCKET_NAME/manifest.json \
    --content-type "application/manifest+json" \
    --metadata-directive REPLACE \
    --profile $PROFILE

echo ""
echo "✅ Deployment complete!"
echo ""
echo "🌐 Your app is now live at:"
echo "   http://$BUCKET_NAME.s3-website-$REGION.amazonaws.com"
echo ""
echo "🔒 For HTTPS and custom domain, set up CloudFront:"
echo "   1. Go to AWS CloudFront console"
echo "   2. Create distribution"
echo "   3. Origin: $BUCKET_NAME.s3-website-$REGION.amazonaws.com"
echo "   4. Viewer Protocol Policy: Redirect HTTP to HTTPS"
echo "   5. Default Root Object: index.html"
echo ""
echo "💡 Tip: Save this URL - your 5-Minute Challenge is now accessible worldwide!"

# Save deployment info
cat > deployment-info.txt << EOF
5-Minute Challenge Deployment
============================
Date: $(date)
Bucket: $BUCKET_NAME
Region: $REGION
URL: http://$BUCKET_NAME.s3-website-$REGION.amazonaws.com

To update:
aws s3 sync ./web s3://$BUCKET_NAME --delete --profile $PROFILE

To delete:
aws s3 rb s3://$BUCKET_NAME --force --profile $PROFILE
EOF

echo "📝 Deployment info saved to deployment-info.txt"