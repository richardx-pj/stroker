#!/bin/bash

# CloudFront + SSL Setup for privatejoi.com
echo "🚀 Setting up CloudFront + SSL for privatejoi.com"
echo "================================================"

DOMAIN="privatejoi.com"
BUCKET_NAME="5min-challenge-app-1754088609"
REGION="us-east-1"

echo "📋 Configuration:"
echo "   Domain: $DOMAIN"
echo "   Bucket: $BUCKET_NAME"
echo "   Region: $REGION"
echo ""

echo "🔍 Step 1: Checking if domain exists in Route 53..."
HOSTED_ZONE_ID=$(aws route53 list-hosted-zones-by-name --dns-name $DOMAIN --query "HostedZones[?Name=='$DOMAIN.'].Id" --output text 2>/dev/null | cut -d'/' -f3)

if [ -z "$HOSTED_ZONE_ID" ]; then
    echo "📝 Creating Route 53 hosted zone for $DOMAIN..."
    HOSTED_ZONE_ID=$(aws route53 create-hosted-zone \
        --name $DOMAIN \
        --caller-reference $(date +%s) \
        --query "HostedZone.Id" \
        --output text | cut -d'/' -f3)
    
    echo "✅ Created hosted zone: $HOSTED_ZONE_ID"
    echo ""
    echo "🔔 IMPORTANT: Update your domain's nameservers at Fasthosts:"
    aws route53 get-hosted-zone --id $HOSTED_ZONE_ID --query "DelegationSet.NameServers" --output table
    echo ""
    echo "⏰ DNS propagation can take 24-48 hours. Continue anyway? (y/n)"
    read -r continue
    if [ "$continue" != "y" ]; then
        echo "Exiting. Run this script again after updating nameservers."
        exit 0
    fi
else
    echo "✅ Found existing hosted zone: $HOSTED_ZONE_ID"
fi

echo ""
echo "🔒 Step 2: Requesting SSL certificate..."
CERT_ARN=$(aws acm request-certificate \
    --domain-name $DOMAIN \
    --subject-alternative-names "www.$DOMAIN" \
    --validation-method DNS \
    --region us-east-1 \
    --query "CertificateArn" \
    --output text)

echo "✅ Certificate requested: $CERT_ARN"
echo ""

echo "⏳ Waiting for certificate validation details..."
sleep 10

# Get validation records
aws acm describe-certificate --certificate-arn $CERT_ARN --region us-east-1 \
    --query "Certificate.DomainValidationOptions[].ResourceRecord" \
    --output table

echo ""
echo "📝 Step 3: Creating DNS validation records..."

# Get validation records and create them
VALIDATION_RECORDS=$(aws acm describe-certificate --certificate-arn $CERT_ARN --region us-east-1 \
    --query "Certificate.DomainValidationOptions[].ResourceRecord" --output json)

echo "$VALIDATION_RECORDS" | jq -r '.[] | "\(.Name) \(.Type) \(.Value)"' | while read name type value; do
    echo "Creating validation record: $name"
    
    cat > /tmp/change-batch.json << EOF
{
    "Changes": [{
        "Action": "CREATE",
        "ResourceRecordSet": {
            "Name": "$name",
            "Type": "$type",
            "TTL": 300,
            "ResourceRecords": [{"Value": "$value"}]
        }
    }]
}
EOF
    
    aws route53 change-resource-record-sets \
        --hosted-zone-id $HOSTED_ZONE_ID \
        --change-batch file:///tmp/change-batch.json
done

echo ""
echo "⏳ Step 4: Waiting for certificate validation (this may take several minutes)..."
aws acm wait certificate-validated --certificate-arn $CERT_ARN --region us-east-1

echo "✅ Certificate validated!"
echo ""

echo "☁️ Step 5: Creating CloudFront distribution..."

cat > /tmp/cloudfront-config.json << EOF
{
    "CallerReference": "$(date +%s)",
    "Comment": "5-Minute Challenge - $DOMAIN",
    "DefaultRootObject": "index.html",
    "Origins": {
        "Quantity": 1,
        "Items": [
            {
                "Id": "S3-$BUCKET_NAME",
                "DomainName": "$BUCKET_NAME.s3-website-$REGION.amazonaws.com",
                "CustomOriginConfig": {
                    "HTTPPort": 80,
                    "HTTPSPort": 443,
                    "OriginProtocolPolicy": "http-only"
                }
            }
        ]
    },
    "DefaultCacheBehavior": {
        "TargetOriginId": "S3-$BUCKET_NAME",
        "ViewerProtocolPolicy": "redirect-to-https",
        "TrustedSigners": {
            "Enabled": false,
            "Quantity": 0
        },
        "ForwardedValues": {
            "QueryString": false,
            "Cookies": {"Forward": "none"}
        },
        "MinTTL": 0,
        "DefaultTTL": 86400,
        "MaxTTL": 31536000
    },
    "Enabled": true,
    "Aliases": {
        "Quantity": 2,
        "Items": ["$DOMAIN", "www.$DOMAIN"]
    },
    "ViewerCertificate": {
        "ACMCertificateArn": "$CERT_ARN",
        "SSLSupportMethod": "sni-only",
        "MinimumProtocolVersion": "TLSv1.2_2021"
    },
    "CustomErrorPages": {
        "Quantity": 1,
        "Items": [
            {
                "ErrorCode": 404,
                "ResponsePagePath": "/index.html",
                "ResponseCode": "200",
                "ErrorCachingMinTTL": 300
            }
        ]
    }
}
EOF

DISTRIBUTION_ID=$(aws cloudfront create-distribution \
    --distribution-config file:///tmp/cloudfront-config.json \
    --query "Distribution.Id" \
    --output text)

echo "✅ CloudFront distribution created: $DISTRIBUTION_ID"
echo ""

echo "⏳ Getting CloudFront domain name..."
CLOUDFRONT_DOMAIN=$(aws cloudfront get-distribution --id $DISTRIBUTION_ID \
    --query "Distribution.DomainName" --output text)

echo "✅ CloudFront domain: $CLOUDFRONT_DOMAIN"
echo ""

echo "📝 Step 6: Creating DNS records..."

# Create A record for root domain
cat > /tmp/root-record.json << EOF
{
    "Changes": [{
        "Action": "CREATE",
        "ResourceRecordSet": {
            "Name": "$DOMAIN",
            "Type": "A",
            "AliasTarget": {
                "DNSName": "$CLOUDFRONT_DOMAIN",
                "EvaluateTargetHealth": false,
                "HostedZoneId": "Z2FDTNDATAQYW2"
            }
        }
    }]
}
EOF

aws route53 change-resource-record-sets \
    --hosted-zone-id $HOSTED_ZONE_ID \
    --change-batch file:///tmp/root-record.json

# Create A record for www subdomain
cat > /tmp/www-record.json << EOF
{
    "Changes": [{
        "Action": "CREATE",
        "ResourceRecordSet": {
            "Name": "www.$DOMAIN",
            "Type": "A",
            "AliasTarget": {
                "DNSName": "$CLOUDFRONT_DOMAIN",
                "EvaluateTargetHealth": false,
                "HostedZoneId": "Z2FDTNDATAQYW2"
            }
        }
    }]
}
EOF

aws route53 change-resource-record-sets \
    --hosted-zone-id $HOSTED_ZONE_ID \
    --change-batch file:///tmp/www-record.json

echo ""
echo "🎉 Setup complete!"
echo ""
echo "📋 Deployment Summary:"
echo "====================="
echo "Domain: https://$DOMAIN"
echo "WWW: https://www.$DOMAIN"
echo "CloudFront Distribution: $DISTRIBUTION_ID"
echo "SSL Certificate: $CERT_ARN"
echo "Route 53 Hosted Zone: $HOSTED_ZONE_ID"
echo ""
echo "⏰ CloudFront deployment takes 15-30 minutes to fully propagate worldwide."
echo "🔔 Make sure to update your nameservers at Fasthosts to:"
aws route53 get-hosted-zone --id $HOSTED_ZONE_ID --query "DelegationSet.NameServers" --output text
echo ""
echo "🌐 Your 5-Minute Challenge will be live at:"
echo "   https://$DOMAIN"
echo "   https://www.$DOMAIN"

# Save deployment info
cat > cloudfront-deployment-info.txt << EOF
CloudFront + SSL Deployment for privatejoi.com
==============================================
Date: $(date)
Domain: $DOMAIN
CloudFront Distribution: $DISTRIBUTION_ID
SSL Certificate: $CERT_ARN
Route 53 Hosted Zone: $HOSTED_ZONE_ID
CloudFront Domain: $CLOUDFRONT_DOMAIN

URLs:
- https://$DOMAIN
- https://www.$DOMAIN

To update website:
aws s3 sync ./web s3://$BUCKET_NAME --delete

To invalidate CloudFront cache:
aws cloudfront create-invalidation --distribution-id $DISTRIBUTION_ID --paths "/*"

Nameservers to set at Fasthosts:
$(aws route53 get-hosted-zone --id $HOSTED_ZONE_ID --query "DelegationSet.NameServers" --output text)
EOF

echo "📝 Detailed info saved to cloudfront-deployment-info.txt"