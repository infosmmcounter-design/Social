import type { LocaleCode } from "./locales";

/** Core UI dictionary — every locale must cover these keys (fallback → en). */
export type MsgKey =
  | "nav.home"
  | "nav.listings"
  | "nav.services"
  | "nav.sellers"
  | "nav.createDeal"
  | "nav.sell"
  | "nav.chats"
  | "nav.orders"
  | "nav.deals"
  | "nav.account"
  | "nav.blog"
  | "nav.login"
  | "nav.signup"
  | "nav.logout"
  | "nav.admin"
  | "nav.dashboard"
  | "nav.language"
  | "nav.help"
  | "nav.privacy"
  | "nav.terms"
  | "nav.refund"
  | "nav.escrowFees"
  | "nav.prohibited"
  | "nav.about"
  | "nav.contact"
  | "nav.faq"
  | "nav.scamAlerts"
  | "home.kicker"
  | "home.buyPath"
  | "home.sellPath"
  | "home.trustTitle"
  | "home.trustDeals"
  | "home.trustProtected"
  | "home.trustFee"
  | "home.trustDispute"
  | "home.trustSellers"
  | "home.trustListings"
  | "home.trustNote"
  | "home.browseHint"
  | "home.emptyHint"
  | "home.viewAll"
  | "home.supportTitle"
  | "home.supportBody"
  | "home.supportChat"
  | "footer.buySell"
  | "footer.trust"
  | "footer.legal"
  | "footer.supportPromise"
  | "home.headline"
  | "home.sub"
  | "home.search"
  | "home.searchBtn"
  | "home.browse"
  | "home.listings"
  | "home.services"
  | "home.accounts"
  | "home.sellers"
  | "home.all"
  | "home.recommended"
  | "home.sortRecommended"
  | "home.dealTitle"
  | "home.deal1"
  | "home.deal1d"
  | "home.deal2"
  | "home.deal2d"
  | "home.deal3"
  | "home.deal3d"
  | "home.deal4"
  | "home.deal4d"
  | "cat.youtube"
  | "cat.facebook"
  | "cat.tiktok"
  | "cat.instagram"
  | "cat.x"
  | "cat.ai"
  | "cat.freelance"
  | "cat.other"
  | "card.soldBy"
  | "card.monetized"
  | "card.notMonetized"
  | "filter.allChannels"
  | "filter.monetizedChannel"
  | "filter.nonMonetizedChannel"
  | "filter.allHere"
  | "filter.monetized"
  | "filter.notMonetized"
  | "filter.minPrice"
  | "filter.maxPrice"
  | "filter.minSubscribers"
  | "filter.minFollowers"
  | "card.noReviews"
  | "card.official"
  | "card.seller"
  | "card.listing"
  | "card.listings"
  | "chat.fab"
  | "chat.withEscrow"
  | "chat.myChats"
  | "chat.private"
  | "chat.empty"
  | "deals.title"
  | "deals.buying"
  | "deals.selling"
  | "deals.inProgress"
  | "deals.all"
  | "deals.emptyBuy"
  | "deals.emptySell"
  | "deals.browse"
  | "deals.login"
  | "deals.item"
  | "account.login"
  | "account.edit"
  | "account.view"
  | "account.wallet"
  | "account.walletHint"
  | "account.deposit"
  | "account.depositAmount"
  | "account.depositNote"
  | "account.applySell"
  | "account.buyer"
  | "account.seller"
  | "account.country"
  | "account.phone"
  | "account.bio"
  | "account.save"
  | "account.saved"
  | "account.days"
  | "auth.username"
  | "auth.generateUser"
  | "auth.emailOptional"
  | "auth.backupTitle"
  | "auth.backupHint"
  | "auth.savedCode"
  | "auth.continue"
  | "auth.loginId"
  | "auth.recoverLink"
  | "auth.recoverTitle"
  | "auth.recoverHint"
  | "auth.newBackup"
  | "listings.freelanceIntro"
  | "home.newest"
  | "home.priceAsc"
  | "home.priceDesc"
  | "home.noListings"
  | "home.noSellers"
  | "freelance.badge"
  | "freelance.delivery"
  | "freelance.revisions"
  | "freelance.days"
  | "freelance.orderGig"
  | "freelance.notes"
  | "freelance.sla"
  | "freelance.sold"
  | "freelance.purchased"
  | "freelance.soldTimes"
  | "common.available"
  | "common.soldOut"
  | "common.loading"
  | "common.verified"
  | "common.price"
  | "common.escrowFee"
  | "common.total"
  | "listing.back"
  | "listing.privateHidden"
  | "listing.requestPrivate"
  | "listing.viewSeller"
  | "listing.startEscrow"
  | "listing.guestNote"
  | "listing.stockLabel"
  | "listing.quantity"
  | "listing.qtyOver"
  | "listing.each"
  | "listing.sla"
  | "listing.yourName"
  | "listing.yourEmail"
  | "listing.transferNotes"
  | "listing.payWith"
  | "listing.buyNow"
  | "listing.opening"
  | "listing.channelUrl"
  | "listing.hideUrl"
  | "listing.showUrl"
  | "listing.hideUrlHint"
  | "listing.showUrlHint"
  | "listing.successTitle"
  | "listing.successBody"
  | "listing.successGigTitle"
  | "listing.successGigBody"
  | "listing.successOk"
  | "listing.delete"
  | "listing.deleteConfirm"
  | "listing.deleted"
  | "listing.needVerifyTitle"
  | "listing.needVerifyBody"
  | "listing.needVerifyCta"
  | "listing.loadingMore"
  | "deal.escrowPay"
  | "deal.iPaid"
  | "deal.comeAgain"
  | "deal.chat"
  | "deal.asEscrow"
  | "deal.send"
  | "deal.deliverySla"
  | "deal.claimRefund"
  | "deal.cancel"
  | "deal.holdGuide"
  | "createDeal.title"
  | "createDeal.sub"
  | "createDeal.copy"
  | "createDeal.create"
  | "createDeal.privateOptional"
  | "offer.guideTitle"
  | "offer.payEscrow"
  | "offer.creatorPaidByUs"
  | "orders.title"
  | "orders.track"
  | "blog.title"
  | "seo.title"
  | "seo.description"
  | "footer.escrow"
  | "help.title"
  | "help.sub"
  | "help.contact"
  | "help.contactBody"
  | "help.faq"
  | "help.escrowBadge"
  | "help.chatEscrow"
  | "help.chatEscrowSub"
  | "help.startEscrowChat"
  | "help.firstMessage"
  | "help.messagePlaceholder"
  | "help.orEmail"
  | "help.quickLinks"
  | "privacy.title"
  | "privacy.updated"
  | "privacy.s1Title"
  | "privacy.s1Body"
  | "privacy.s2Title"
  | "privacy.s2Body"
  | "privacy.s3Title"
  | "privacy.s3Body"
  | "privacy.s4Title"
  | "privacy.s4Body"
  | "privacy.s5Title"
  | "privacy.s5Body"
  | "privacy.s6Title"
  | "privacy.s6Body"
  | "reviews.buyerReviews"
  | "reviews.publicNote"
  | "reviews.none"
  | "reviews.reviewSeller"
  | "reviews.rating"
  | "reviews.yourReview"
  | "reviews.writeInYourLang"
  | "reviews.post"
  | "reviews.buyerLanguage"
  | "reviews.shownInBuyerLang"
  | "notif.title"
  | "notif.markAll"
  | "notif.empty"
  | "notif.open"
  | "notif.dismiss"
  | "notif.prefsTitle"
  | "notif.prefsHint"
  | "notif.styleOnscreen"
  | "notif.styleOnscreenHint"
  | "notif.styleInbox"
  | "notif.styleInboxHint"
  | "notif.soundToggle"
  | "deal.deliveredTitle"
  | "deal.deliveredHint"
  | "deal.iReceivedIt"
  | "deal.completePayoutPending"
  | "deal.completePayoutDone"
  | "deals.stepPay"
  | "deals.stepWaitDelivery"
  | "deals.stepConfirm"
  | "deals.stepReview"
  | "wallet.title"
  | "wallet.back"
  | "wallet.available"
  | "wallet.watchingHeld"
  | "wallet.deposit"
  | "wallet.withdraw"
  | "wallet.tabOverview"
  | "wallet.tabProgress"
  | "wallet.tabDeposits"
  | "wallet.tabWithdrawals"
  | "wallet.tabRefunds"
  | "wallet.tabActivity"
  | "wallet.depositLane"
  | "wallet.networkGroup"
  | "wallet.active"
  | "wallet.open"
  | "wallet.notSet"
  | "wallet.trcOnly"
  | "wallet.bepOnly"
  | "wallet.trcReady"
  | "wallet.bepReady"
  | "wallet.depositWindow"
  | "wallet.autoCredit"
  | "wallet.sendHere"
  | "wallet.amountDeposit"
  | "wallet.watchDeposit"
  | "wallet.watchingNet"
  | "wallet.copied"
  | "wallet.copyAmount"
  | "wallet.withdrawHint"
  | "wallet.network"
  | "wallet.amountUsdt"
  | "wallet.yourAddress"
  | "wallet.requestWithdraw"
  | "wallet.progressEmpty"
  | "wallet.depositsEmpty"
  | "wallet.withdrawalsEmpty"
  | "wallet.refundsEmpty"
  | "wallet.activityEmpty"
  | "wallet.cancel"
  | "wallet.needHelp"
  | "wallet.confirmations";

type Dict = Record<MsgKey, string>;

const en: Dict = {
  "nav.home": "Home",
  "nav.listings": "Listings",
  "nav.services": "Services",
  "nav.sellers": "Sellers",
  "nav.createDeal": "Create deal",
  "nav.sell": "Sell",
  "nav.chats": "Chats",
  "nav.orders": "Orders",
  "nav.deals": "Deals",
  "nav.account": "Account",
  "nav.blog": "Blog",
  "nav.login": "Log in",
  "nav.signup": "Sign up",
  "nav.logout": "Log out",
  "nav.admin": "Admin",
  "nav.dashboard": "Dashboard",
  "nav.language": "Language",
  "nav.help": "Help & Support",
  "nav.privacy": "Privacy Policy",
  "nav.terms": "Terms of Service",
  "nav.refund": "Refund & Dispute Policy",
  "nav.escrowFees": "Escrow Fees",
  "nav.prohibited": "Prohibited Items",
  "nav.about": "About",
  "nav.contact": "Contact",
  "nav.faq": "FAQ",
  "nav.scamAlerts": "Scam Alerts",
  "home.kicker": "Escrow-protected marketplace",
  "home.headline": "Buy social accounts, freelance services & tools with confidence.",
  "home.sub":
    "Pay USDT (TRC20 / BEP20) into escrow. Chat with seller and admin until delivery is confirmed.",
  "home.buyPath": "Browse & buy",
  "home.sellPath": "Start selling",
  "home.trustTitle": "Why buyers trust SocialsFlip",
  "home.trustDeals": "Completed deals",
  "home.trustProtected": "Protected in escrow volume",
  "home.trustFee": "Published escrow fee",
  "home.trustDispute": "Hold / dispute window",
  "home.trustSellers": "Verified sellers",
  "home.trustListings": "Live listings",
  "home.trustNote":
    "Reviews come from completed deals. Escrow fee and hold windows are shown again before you pay.",
  "home.browseHint": "Pick a category to filter — counts show live listings on this board.",
  "home.emptyHint": "No listings yet in this category. Try another board or check back soon.",
  "home.viewAll": "View all listings",
  "home.supportTitle": "Need help?",
  "home.supportBody":
    "Chat with escrow support from Help. We aim to respond within a few hours on business days.",
  "home.supportChat": "Open Help & chat",
  "home.search": "Search listings on this page",
  "home.searchBtn": "Search",
  "home.browse": "Browse",
  "home.listings": "Listings",
  "home.services": "Freelance",
  "home.accounts": "Accounts",
  "home.sellers": "Sellers",
  "home.all": "All",
  "home.recommended": "Recommended",
  "home.sortRecommended": "Highest rating",
  "home.dealTitle": "How a safe deal works",
  "home.deal1": "Find a listing",
  "home.deal1d": "Choose the account, service, or tool.",
  "home.deal2": "Pay into escrow",
  "home.deal2d": "USDT stays held until delivery.",
  "home.deal3": "Receive it",
  "home.deal3d": "The seller transfers the account or delivers the work.",
  "home.deal4": "Confirm",
  "home.deal4d": "You confirm, then escrow releases the payment.",
  "cat.youtube": "YouTube",
  "cat.facebook": "Facebook",
  "cat.tiktok": "TikTok",
  "cat.instagram": "Instagram",
  "cat.x": "X (Twitter)",
  "cat.ai": "AI Tools",
  "cat.freelance": "Freelance Services",
  "cat.other": "Subscriptions & Other",
  "card.soldBy": "Sold by SocialsFlip",
  "card.monetized": "Monetized",
  "card.notMonetized": "Not monetized",
  "filter.allChannels": "All channels",
  "filter.monetizedChannel": "Monetized channel",
  "filter.nonMonetizedChannel": "Non-monetized channel",
  "filter.allHere": "All in this section",
  "filter.monetized": "Monetized",
  "filter.notMonetized": "Not monetized",
  "filter.minPrice": "Min $",
  "filter.maxPrice": "Max $",
  "filter.minSubscribers": "Min subscribers",
  "filter.minFollowers": "Min followers",
  "card.noReviews": "No reviews yet",
  "card.official": "Official store",
  "card.seller": "Seller",
  "card.listing": "listing",
  "card.listings": "listings",
  "chat.fab": "Chat",
  "chat.withEscrow": "Chat with Escrow",
  "chat.myChats": "My chats",
  "chat.private": "Private chat · deals protected by escrow",
  "chat.empty": "No chats yet. Open a listing to message a seller, or start an escrow chat below.",
  "deals.title": "My deals",
  "deals.buying": "Buying",
  "deals.selling": "Selling",
  "deals.inProgress": "In progress",
  "deals.all": "All deals",
  "deals.emptyBuy": "No purchases in progress right now.",
  "deals.emptySell": "No sales in progress right now.",
  "deals.browse": "Browse listings",
  "deals.login": "Log in to see the deals you are buying or selling.",
  "deals.item": "Item",
  "account.login": "Create an account to keep a profile, a personal wallet, and your deals.",
  "account.edit": "Edit profile",
  "account.view": "View profile",
  "account.wallet": "Wallet",
  "account.walletHint":
    "Pick TRC20 or BEP20, copy the address, and send the exact amount shown. The balance updates on its own after the network confirms.",
  "account.deposit": "Show exact amount",
  "account.depositAmount": "Amount (USDT)",
  "account.depositNote": "Transaction hash or note",
  "account.applySell": "Apply to sell",
  "account.buyer": "Buyer",
  "account.seller": "Seller",
  "account.country": "Country",
  "account.phone": "Phone",
  "account.bio": "Bio",
  "account.save": "Save profile",
  "account.saved": "Profile saved.",
  "account.days": "Days",
  "auth.username": "Username",
  "auth.generateUser": "Generate username",
  "auth.emailOptional": "Email (Gmail, Yahoo, Outlook, or any inbox)",
  "auth.backupTitle": "Save your backup code",
  "auth.backupHint":
    "This is the only time we show this code. Keep it somewhere safe. If you lose the password, this code opens the account.",
  "auth.savedCode": "I saved this code",
  "auth.continue": "Continue",
  "auth.loginId": "Username or email",
  "auth.recoverLink": "Lost password? Use your backup code",
  "auth.recoverTitle": "Recover account",
  "auth.recoverHint": "Enter your username and the backup code you saved, then choose a new password.",
  "auth.newBackup": "Create a new backup code",
  "listings.freelanceIntro":
    "Freelance services — YouTube editing, Instagram growth, AI setup, and more. Buyers pay escrow; you deliver in chat.",
  "home.newest": "Newest",
  "home.priceAsc": "Price: low → high",
  "home.priceDesc": "Price: high → low",
  "home.noListings": "No listings yet in this category",
  "home.noSellers": "No sellers yet.",
  "freelance.badge": "Freelance gig",
  "freelance.delivery": "Delivery",
  "freelance.revisions": "Revisions",
  "freelance.days": "days",
  "freelance.orderGig": "Order this gig / Start escrow",
  "freelance.notes": "What you need from the freelancers (brief, links, files…)",
  "freelance.sla":
    "The seller has 24 hours to accept. The deal starts after payment and that acceptance. Delivery is marked when the work is finished.",
  "freelance.sold": "sold",
  "freelance.purchased": "Purchased by customers",
  "freelance.soldTimes": "times sold",
  "common.available": "available",
  "common.soldOut": "Sold out",
  "common.loading": "Loading…",
  "common.verified": "Verified",
  "common.price": "Price",
  "common.escrowFee": "Escrow fee",
  "common.total": "Total",
  "listing.back": "Back",
  "listing.privateHidden":
    "Hidden until escrow deal starts or seller/admin approves your request.",
  "listing.requestPrivate": "Request private details",
  "listing.viewSeller": "View seller profile",
  "listing.startEscrow": "Start Escrow Deal",
  "listing.guestNote":
    "Guests can buy without an account. A 3-way chat opens with Buyer, Seller, and Admin.",
  "listing.stockLabel": "Available stock",
  "listing.quantity": "Quantity",
  "listing.qtyOver": "You are selecting more than the available stock.",
  "listing.each": "each",
  "listing.sla":
    "The seller has 24 hours to respond and accept. If there is no response, the deal can be cancelled. Delivery time is separate and is marked when the work is finished.",
  "listing.yourName": "Your name",
  "listing.yourEmail": "Your email",
  "listing.transferNotes": "Transfer details / notes",
  "listing.payWith": "Pay with",
  "listing.buyNow": "Buy Now / Start Escrow Deal",
  "listing.opening": "Opening deal…",
  "listing.channelUrl": "Channel or page URL",
  "listing.hideUrl": "Hide URL until escrow",
  "listing.showUrl": "Show URL publicly",
  "listing.hideUrlHint":
    "Buyers cannot see this link until an escrow deal starts.",
  "listing.showUrlHint":
    "Buyers can see this channel or page link on the listing page.",
  "listing.successTitle": "Your listing is live",
  "listing.successBody":
    "Your listing was posted successfully. Buyers can find it on the marketplace now.",
  "listing.successGigTitle": "Your gig is live",
  "listing.successGigBody":
    "Your freelance gig was posted successfully. Buyers can order it with escrow now.",
  "listing.successOk": "Done",
  "listing.delete": "Delete",
  "listing.deleteConfirm": "Delete this listing? Buyers will no longer see it.",
  "listing.deleted": "Listing deleted.",
  "listing.needVerifyTitle": "Verify your profile to list",
  "listing.needVerifyBody":
    "Submit your ID card on Account to verify your profile. Until then you cannot publish listings.",
  "listing.needVerifyCta": "Go to Account",
  "listing.loadingMore": "Loading more listings…",
  "deal.escrowPay": "Escrow crypto payment",
  "deal.iPaid": "I have made the payment",
  "deal.comeAgain": "I'll come again",
  "deal.chat": "Deal chat",
  "deal.asEscrow": "As Escrow",
  "deal.send": "Send",
  "deal.deliverySla": "Seller has 24 hours to accept this deal",
  "deal.claimRefund": "Claim refund (no response)",
  "deal.cancel": "Cancel deal",
  "deal.holdGuide":
    "Funds stay held in SocialsFlip escrow until the seller accepts, the work is delivered, you confirm receipt, and escrow marks the deal complete. Never pay the seller directly.",
  "createDeal.title": "Create deal",
  "createDeal.sub":
    "Create a secure escrow link for a buyer outside SocialsFlip. Share it anywhere — they pay into escrow, not to you directly.",
  "createDeal.copy": "Copy link",
  "createDeal.create": "Create deal & get share link",
  "createDeal.privateOptional": "Private handle / URL (optional)",
  "offer.guideTitle": "Buyer guide — how this deal works",
  "offer.payEscrow": "Pay escrow & open deal chat",
  "offer.creatorPaidByUs": "Paid by SocialsFlip escrow after delivery",
  "orders.title": "Track your order",
  "orders.track": "Open escrow deal room",
  "blog.title": "Blog",
  "seo.title": "SocialsFlip – Safe Marketplace for Accounts & Services",
  "seo.description":
    "Buy and sell social accounts, freelance gigs, and digital tools with USDT escrow. Funds stay protected until you confirm delivery.",
  "footer.escrow": "Escrow-held payments on marketplace orders",
  "footer.buySell": "Buy & sell",
  "footer.trust": "Trust & support",
  "footer.legal": "Legal",
  "footer.supportPromise": "Support aims to reply within a few hours on business days.",
  "help.title": "Help & Support",
  "help.sub":
    "Escrow deals, freelance gigs, payments, and reviews — quick answers.",
  "help.contact": "Contact support",
  "help.contactBody":
    "For open deals, use the deal chat (buyer + seller + escrow). For account or payment questions, chat with Escrow below.",
  "help.faq": "FAQ",
  "help.escrowBadge": "Direct escrow support",
  "help.chatEscrow": "Chat with Escrow",
  "help.chatEscrowSub":
    "Talk only with SocialsFlip escrow moderators — no seller in this room. Use for payment issues, disputes, or marketplace help.",
  "help.startEscrowChat": "Start chat with Escrow",
  "help.firstMessage": "How can we help?",
  "help.messagePlaceholder": "Describe your issue (order #, payment network…)",
  "help.orEmail": "Or email",
  "help.quickLinks": "Quick links",
  "privacy.title": "Privacy Policy",
  "privacy.updated": "Last updated: November 2026",
  "privacy.s1Title": "1. What we collect",
  "privacy.s1Body":
    "We collect account details you provide (name, email, country), listing content, deal chat messages, payment proofs (transaction hashes), and buyer reviews. Crypto payments go to escrow wallets — we do not store private keys or card numbers.",
  "privacy.s2Title": "2. How we use data",
  "privacy.s2Body":
    "Data is used to run escrow deals, moderate disputes, show public seller ratings, prevent fraud, and improve SocialsFlip. Public profiles show seller name, bio, ratings, and listings. Buyer reviews are public and shown in the language the buyer selected when writing them.",
  "privacy.s3Title": "3. Reviews & language",
  "privacy.s3Body":
    "When a buyer reviews a seller after a completed deal, the review text is stored and displayed publicly in the buyer’s selected language. We do not auto-translate user reviews. Language UI chrome (buttons, labels) still follows the visitor’s language switcher.",
  "privacy.s4Title": "4. Sharing",
  "privacy.s4Body":
    "We share data with escrow moderators as needed for deals, and with payment networks only as required to verify USDT transfers. We do not sell personal data.",
  "privacy.s5Title": "5. Retention & security",
  "privacy.s5Body":
    "Deal records and chats are kept for dispute handling and compliance. Access is limited to authorized admins. Use a strong password and never share credentials outside escrow chat.",
  "privacy.s6Title": "6. Contact",
  "privacy.s6Body":
    "Questions about privacy: privacy@socialsflip.com. For deal support, use Help & Support or your deal chat.",
  "reviews.buyerReviews": "Buyer reviews",
  "reviews.publicNote":
    "Reviews are public and shown in the language each buyer selected when posting.",
  "reviews.none": "No reviews yet.",
  "reviews.reviewSeller": "Review the seller",
  "reviews.rating": "Rating",
  "reviews.yourReview": "Your review",
  "reviews.writeInYourLang":
    "Write in your selected language — it stays public in that language.",
  "reviews.post": "Post public review",
  "reviews.buyerLanguage": "Buyer’s language",
  "reviews.shownInBuyerLang": "Shown in buyer’s language",
  "notif.title": "Notifications",
  "notif.markAll": "Mark all read",
  "notif.empty": "No notifications yet.",
  "notif.open": "Open",
  "notif.dismiss": "Dismiss",
  "notif.prefsTitle": "Alert style",
  "notif.prefsHint": "Choose how you want to hear about deal activity while you browse. Inbox always keeps a quiet history in the bell.",
  "notif.styleOnscreen": "On-screen while online",
  "notif.styleOnscreenHint": "Show a short toast when something happens on the site.",
  "notif.styleInbox": "Inbox only",
  "notif.styleInboxHint": "Quiet mode — new items only appear in the notification bell.",
  "notif.soundToggle": "Play a soft chime with on-screen alerts",
  "deal.deliveredTitle": "This order was marked delivered",
  "deal.deliveredHint": "Tap below when you have it. The deal completes right away. Seller payout waits for admin approval.",
  "deal.iReceivedIt": "I received it",
  "deal.completePayoutPending": "Deal complete. Seller payout is pending admin approval — funds are not auto-credited.",
  "deal.completePayoutDone": "Deal complete. Admin approved the seller payout.",
  "deals.stepPay": "Pay in the deal room",
  "deals.stepWaitDelivery": "Waiting for delivery",
  "deals.stepConfirm": "Tap I received it",
  "deals.stepReview": "Leave a review",
  "wallet.title": "Wallet",
  "wallet.back": "← Back",
  "wallet.available": "Available balance",
  "wallet.watchingHeld": "Watching {pendingDeposit} · Held for withdrawals {pendingWithdraw}",
  "wallet.deposit": "Deposit",
  "wallet.withdraw": "Withdraw",
  "wallet.tabOverview": "Overview",
  "wallet.tabProgress": "In progress",
  "wallet.tabDeposits": "Deposits",
  "wallet.tabWithdrawals": "Withdrawals",
  "wallet.tabRefunds": "Refunds",
  "wallet.tabActivity": "All activity",
  "wallet.depositLane": "Deposit lane",
  "wallet.networkGroup": "USDT network",
  "wallet.active": "Active",
  "wallet.open": "Open",
  "wallet.notSet": "Not set",
  "wallet.trcOnly": "Tron only",
  "wallet.bepOnly": "BNB Smart Chain only",
  "wallet.trcReady": "TRC20 address is not ready yet.",
  "wallet.bepReady": "BEP20 address is not ready yet.",
  "wallet.depositWindow": "{net} deposit window",
  "wallet.autoCredit": "{detail} · auto-credit after confirmations",
  "wallet.sendHere": "Send USDT here · {net}",
  "wallet.amountDeposit": "Amount to deposit (USDT)",
  "wallet.watchDeposit": "Watch {net} deposit",
  "wallet.watchingNet": "Watching {net}. Best-match amount:",
  "wallet.copied": "Copied",
  "wallet.copyAmount": "Copy amount",
  "wallet.withdrawHint": "Withdrawals hold your balance immediately, then escrow sends USDT to your address. Status shows under Withdrawals / In progress.",
  "wallet.network": "Network",
  "wallet.amountUsdt": "Amount (USDT)",
  "wallet.yourAddress": "Your {net} address",
  "wallet.requestWithdraw": "Request {amount} withdrawal",
  "wallet.progressEmpty": "Nothing in progress. Deposits, withdrawals, and escrow holds appear here.",
  "wallet.depositsEmpty": "No deposits yet.",
  "wallet.withdrawalsEmpty": "No withdrawals yet.",
  "wallet.refundsEmpty": "No refunds or returns yet.",
  "wallet.activityEmpty": "Activity appears as money moves — deposits, withdrawals, escrow holds, payouts, and refunds.",
  "wallet.cancel": "Cancel",
  "wallet.needHelp": "Need help with a payment? Contact escrow",
  "wallet.confirmations": "confirmations"
};

/** Partial overrides per locale; missing keys fall back to English. */
const ko: Partial<Dict> = {
  "nav.signup": "가입",
  "listing.yourName": "이름",
  "listing.yourEmail": "이메일",
  "help.chatEscrow": "에스크로와 채팅",
  "help.chatEscrowSub": "판매자 없이 에스크로와만 대화합니다.",
  "help.startEscrowChat": "에스크로 채팅 시작",
  "help.firstMessage": "무엇을 도와드릴까요?",
  "help.messagePlaceholder": "주문 번호나 결제 네트워크를 적어 주세요",
  "cat.youtube": "유튜브",
  "cat.facebook": "페이스북",
  "cat.tiktok": "틱톡",
  "cat.instagram": "인스타그램",
  "cat.x": "X (트위터)",
  "cat.ai": "AI 도구",
  "cat.freelance": "프리랜스 서비스",
  "cat.other": "구독 및 기타",
  "card.soldBy": "SocialsFlip 판매",
  "card.monetized": "수익화됨",
  "card.notMonetized": "미수익화",
  "card.noReviews": "아직 리뷰 없음",
  "card.official": "공식 스토어",
  "card.seller": "판매자",
  "card.listing": "리스팅",
  "card.listings": "리스팅",
  "chat.fab": "채팅",
  "chat.withEscrow": "에스크로와 채팅",
  "chat.myChats": "내 채팅",
  "listings.freelanceIntro": "프리랜스 서비스 — 유튜브 편집, 인스타그램 성장, AI 세팅 등. 구매자는 에스크로로 결제하고, 작업은 채팅으로 전달합니다.",
  "nav.home": "홈",
  "nav.listings": "리스팅",
  "nav.services": "프리랜스",
  "nav.sellers": "판매자",
  "home.services": "프리랜스",
  "home.accounts": "계정",
  "freelance.badge": "프리랜스 긱",
  "nav.createDeal": "딜 만들기",
  "nav.sell": "판매",
  "nav.chats": "채팅",
  "nav.orders": "주문",
  "nav.blog": "블로그",
  "nav.login": "로그인",
  "nav.logout": "로그아웃",
  "nav.language": "언어",
  "home.kicker": "에스크로 보호 마켓플레이스",
  "home.headline": "소셜 계정·서비스·툴을 안전하게 구매하세요.",
  "home.sub":
    "USDT(TRC20/BEP20)를 에스크로로 결제하고, 배송 확인까지 판매자·관리자와 채팅하세요.",
  "home.search": "이 페이지에서 검색",
  "home.searchBtn": "검색",
  "home.browse": "둘러보기",
  "home.listings": "리스팅",
  "home.sellers": "판매자",
  "home.all": "전체",
  "common.available": "재고",
  "common.soldOut": "품절",
  "common.loading": "로딩 중…",
  "listing.startEscrow": "에스크로 딜 시작",
  "listing.buyNow": "구매 / 에스크로 시작",
  "listing.stockLabel": "가용 재고",
  "listing.quantity": "수량",
  "listing.qtyOver": "가용 재고보다 많이 선택했습니다.",
  "listing.each": "개당",
  "deal.escrowPay": "에스크로 암호화폐 결제",
  "deal.iPaid": "결제했습니다",
  "deal.chat": "딜 채팅",
  "createDeal.title": "딜 링크 만들기",
  "createDeal.create": "딜 생성 및 링크 받기",
  "offer.payEscrow": "에스크로 결제 및 채팅 열기",
  "orders.title": "주문 추적",
  "blog.title": "블로그",
  "seo.title": "SocialsFlip: 소셜 계정·서비스·툴 구매",
  "seo.description":
    "에스크로로 보호되는 소셜 마켓플레이스. USDT TRC20/BEP20 결제, 배송까지 자금 보관.",
  "notif.title": "알림",
  "notif.markAll": "모두 읽음",
  "notif.empty": "알림이 없습니다.",
  "notif.open": "열기",
  "notif.dismiss": "닫기",
  "notif.prefsTitle": "알림 방식",
  "notif.prefsHint": "사이트 이용 중 활동 알림을 어떻게 받을지 선택하세요. 벨 받은편지함에는 항상 조용히 쌓입니다.",
  "notif.styleOnscreen": "온라인 시 화면 알림",
  "notif.styleOnscreenHint": "새 활동이 있으면 짧은 토스트를 표시합니다.",
  "notif.styleInbox": "받은편지함만",
  "notif.styleInboxHint": "조용 모드 — 새 항목은 알림 벨에만 표시됩니다.",
  "notif.soundToggle": "화면 알림과 함께 짧은 알림음 재생",
  "deal.deliveredTitle": "판매자가 배송 완료로 표시했습니다",
  "deal.deliveredHint": "받았으면 아래를 누르세요. 거래가 바로 완료됩니다. 판매자 정산은 관리자 승인 후입니다.",
  "deal.iReceivedIt": "받았습니다",
  "deal.completePayoutPending": "거래 완료. 판매자 정산은 관리자 승인 대기 중이며 자동 입금되지 않습니다.",
  "deal.completePayoutDone": "거래 완료. 관리자가 판매자 정산을 승인했습니다.",
  "deals.stepPay": "거래방에서 결제",
  "deals.stepWaitDelivery": "배송 대기",
  "deals.stepConfirm": "받았습니다 누르기",
  "deals.stepReview": "리뷰 남기기",
  "wallet.title": "지갑",
  "wallet.back": "← 뒤로",
  "wallet.available": "사용 가능 잔액",
  "wallet.watchingHeld": "입금 감시 {pendingDeposit} · 출금 보류 {pendingWithdraw}",
  "wallet.deposit": "입금",
  "wallet.withdraw": "출금",
  "wallet.tabOverview": "개요",
  "wallet.tabProgress": "진행 중",
  "wallet.tabDeposits": "입금",
  "wallet.tabWithdrawals": "출금",
  "wallet.tabRefunds": "환불",
  "wallet.tabActivity": "전체 내역",
  "wallet.depositLane": "입금 레인",
  "wallet.networkGroup": "USDT 네트워크",
  "wallet.active": "활성",
  "wallet.open": "열기",
  "wallet.notSet": "미설정",
  "wallet.trcOnly": "트론 전용",
  "wallet.bepOnly": "BNB 스마트체인 전용",
  "wallet.trcReady": "TRC20 주소가 아직 준비되지 않았습니다.",
  "wallet.bepReady": "BEP20 주소가 아직 준비되지 않았습니다.",
  "wallet.depositWindow": "{net} 입금 창",
  "wallet.autoCredit": "{detail} · 확인 후 자동 입금",
  "wallet.sendHere": "USDT를 여기로 보내세요 · {net}",
  "wallet.amountDeposit": "입금 금액 (USDT)",
  "wallet.watchDeposit": "{net} 입금 감시",
  "wallet.watchingNet": "{net} 감시 중. 최적 매칭 금액:",
  "wallet.copied": "복사됨",
  "wallet.copyAmount": "금액 복사",
  "wallet.withdrawHint": "출금 요청 시 잔액이 바로 보류되고, 에스크로가 USDT를 주소로 보냅니다. 상태는 출금/진행 중 탭에서 확인하세요.",
  "wallet.network": "네트워크",
  "wallet.amountUsdt": "금액 (USDT)",
  "wallet.yourAddress": "내 {net} 주소",
  "wallet.requestWithdraw": "{amount} 출금 요청",
  "wallet.progressEmpty": "진행 중인 항목이 없습니다. 입금, 출금, 에스크로 보류가 여기에 표시됩니다.",
  "wallet.depositsEmpty": "입금 내역이 없습니다.",
  "wallet.withdrawalsEmpty": "출금 내역이 없습니다.",
  "wallet.refundsEmpty": "환불/반환 내역이 없습니다.",
  "wallet.activityEmpty": "입금, 출금, 에스크로 보류, 정산, 환불이 발생하면 여기에 표시됩니다.",
  "wallet.cancel": "취소",
  "wallet.needHelp": "결제 도움이 필요하신가요? 에스크로에 문의",
  "wallet.confirmations": "확인"
};

const ar: Partial<Dict> = {
  "nav.signup": "إنشاء حساب",
  "listing.yourName": "اسمك",
  "listing.yourEmail": "بريدك",
  "help.chatEscrow": "محادثة مع الضمان",
  "help.chatEscrowSub": "محادثة مباشرة مع الضمان فقط، بدون البائع.",
  "help.startEscrowChat": "ابدأ المحادثة مع الضمان",
  "help.firstMessage": "كيف نساعدك؟",
  "help.messagePlaceholder": "اشرح المشكلة (رقم الطلب، شبكة الدفع…)",
  "cat.youtube": "يوتيوب",
  "cat.facebook": "فيسبوك",
  "cat.tiktok": "تيك توك",
  "cat.instagram": "إنستغرام",
  "cat.x": "إكس (تويتر)",
  "cat.ai": "أدوات الذكاء الاصطناعي",
  "cat.freelance": "خدمات العمل الحر",
  "cat.other": "اشتراكات وأخرى",
  "card.soldBy": "يبيعها SocialsFlip",
  "card.monetized": "مُفعّل الربح",
  "card.notMonetized": "غير مُفعّل الربح",
  "card.noReviews": "لا توجد مراجعات بعد",
  "card.official": "المتجر الرسمي",
  "card.seller": "البائع",
  "card.listing": "قائمة",
  "card.listings": "قوائم",
  "chat.fab": "محادثة",
  "chat.withEscrow": "محادثة مع الضمان",
  "chat.myChats": "محادثاتي",
  "listings.freelanceIntro": "خدمات العمل الحر — مونتاج يوتيوب، نمو إنستغرام، إعداد الذكاء الاصطناعي وغيرها. يدفع المشتري عبر الضمان، والتسليم يتم في المحادثة.",
  "nav.home": "الرئيسية",
  "nav.listings": "القوائم",
  "nav.sellers": "البائعون",
  "nav.createDeal": "إنشاء صفقة",
  "nav.sell": "بيع",
  "nav.chats": "المحادثات",
  "nav.orders": "الطلبات",
  "nav.deals": "الصفقات",
  "nav.account": "الحساب",
  "deals.title": "صفقاتي",
  "deals.buying": "أشتري",
  "deals.selling": "أبيع",
  "deals.emptyBuy": "لا توجد مشتريات جارية الآن.",
  "deals.browse": "تصفح القوائم",
  "account.wallet": "المحفظة",
  "account.edit": "تعديل الملف",
  "account.applySell": "قدّم للبيع",
  "account.deposit": "إرسال إيداع",
  "chat.private": "محادثة خاصة · الصفقات محمية بالضمان",
  "chat.empty": "لا توجد محادثات بعد. افتح قائمة لمراسلة البائع، أو ابدأ محادثة الضمان.",
  "nav.blog": "المدونة",
  "nav.login": "تسجيل الدخول",
  "nav.logout": "تسجيل الخروج",
  "nav.language": "اللغة",
  "home.kicker": "سوق محمي بالضمان",
  "home.headline": "اشترِ حسابات وخدمات وأدوات التواصل بثقة.",
  "home.sub":
    "ادفع USDT (TRC20 / BEP20) إلى الضمان. تحدث مع البائع والمشرف حتى تأكيد التسليم.",
  "home.search": "ابحث في هذه الصفحة",
  "home.searchBtn": "بحث",
  "home.browse": "تصفح",
  "home.listings": "القوائم",
  "home.sellers": "البائعون",
  "home.all": "الكل",
  "common.available": "متاح",
  "common.soldOut": "نفد المخزون",
  "common.loading": "جاري التحميل…",
  "listing.startEscrow": "بدء صفقة الضمان",
  "listing.buyNow": "اشترِ الآن / ابدأ الضمان",
  "listing.stockLabel": "المخزون المتاح",
  "listing.quantity": "الكمية",
  "listing.qtyOver": "أنت تختار أكثر من المخزون المتاح.",
  "listing.each": "للوحدة",
  "deal.escrowPay": "دفع العملة المشفرة للضمان",
  "deal.iPaid": "لقد قمت بالدفع",
  "deal.chat": "محادثة الصفقة",
  "createDeal.title": "إنشاء رابط صفقة",
  "createDeal.create": "إنشاء الصفقة والحصول على الرابط",
  "offer.payEscrow": "ادفع للضمان وافتح المحادثة",
  "orders.title": "تتبع طلبك",
  "blog.title": "المدونة",
  "seo.title": "SocialsFlip: شراء حسابات وخدمات التواصل",
  "seo.description":
    "سوق محمي بالضمان للحسابات والخدمات. ادفع USDT TRC20/BEP20 — تُحتجز الأموال حتى التسليم.",
  "notif.title": "الإشعارات",
  "notif.markAll": "تعليم الكل كمقروء",
  "notif.empty": "لا إشعارات بعد.",
  "notif.open": "فتح",
  "notif.dismiss": "تجاهل",
  "notif.prefsTitle": "أسلوب التنبيه",
  "notif.prefsHint": "اختر كيف تريد معرفة نشاط الصفقات أثناء التصفح. صندوق الجرس يحتفظ دائماً بسجل هادئ.",
  "notif.styleOnscreen": "على الشاشة أثناء الاتصال",
  "notif.styleOnscreenHint": "اعرض تنبيهاً قصيراً عند حدوث نشاط.",
  "notif.styleInbox": "الصندوق فقط",
  "notif.styleInboxHint": "وضع هادئ — العناصر الجديدة تظهر في جرس الإشعارات فقط.",
  "notif.soundToggle": "تشغيل نغمة خفيفة مع التنبيهات على الشاشة",
  "deal.deliveredTitle": "تم تعليم الطلب كمُسلَّم",
  "deal.deliveredHint": "اضغط أدناه عند الاستلام. تكتمل الصفقة فوراً. صرف البائع ينتظر موافقة المشرف.",
  "deal.iReceivedIt": "استلمتُه",
  "deal.completePayoutPending": "اكتملت الصفقة. صرف البائع بانتظار موافقة المشرف — لا إيداع تلقائي.",
  "deal.completePayoutDone": "اكتملت الصفقة. وافق المشرف على صرف البائع.",
  "deals.stepPay": "ادفع في غرفة الصفقة",
  "deals.stepWaitDelivery": "بانتظار التسليم",
  "deals.stepConfirm": "اضغط استلمتُه",
  "deals.stepReview": "اترك تقييماً",
  "wallet.title": "المحفظة",
  "wallet.back": "← رجوع",
  "wallet.available": "الرصيد المتاح",
  "wallet.watchingHeld": "مراقبة {pendingDeposit} · محجوز للسحب {pendingWithdraw}",
  "wallet.deposit": "إيداع",
  "wallet.withdraw": "سحب",
  "wallet.tabOverview": "نظرة عامة",
  "wallet.tabProgress": "قيد التنفيذ",
  "wallet.tabDeposits": "الإيداعات",
  "wallet.tabWithdrawals": "عمليات السحب",
  "wallet.tabRefunds": "المبالغ المستردة",
  "wallet.tabActivity": "كل النشاط",
  "wallet.depositLane": "مسار الإيداع",
  "wallet.networkGroup": "شبكة USDT",
  "wallet.active": "نشط",
  "wallet.open": "فتح",
  "wallet.notSet": "غير مضبوط",
  "wallet.trcOnly": "ترون فقط",
  "wallet.bepOnly": "BNB Smart Chain فقط",
  "wallet.trcReady": "عنوان TRC20 غير جاهز بعد.",
  "wallet.bepReady": "عنوان BEP20 غير جاهز بعد.",
  "wallet.depositWindow": "نافذة إيداع {net}",
  "wallet.autoCredit": "{detail} · إيداع تلقائي بعد التأكيدات",
  "wallet.sendHere": "أرسل USDT هنا · {net}",
  "wallet.amountDeposit": "مبلغ الإيداع (USDT)",
  "wallet.watchDeposit": "مراقبة إيداع {net}",
  "wallet.watchingNet": "مراقبة {net}. أفضل مبلغ مطابق:",
  "wallet.copied": "تم النسخ",
  "wallet.copyAmount": "نسخ المبلغ",
  "wallet.withdrawHint": "السحب يحجز رصيدك فوراً ثم يرسل الإسكرو USDT إلى عنوانك. الحالة تظهر تحت السحب / قيد التنفيذ.",
  "wallet.network": "الشبكة",
  "wallet.amountUsdt": "المبلغ (USDT)",
  "wallet.yourAddress": "عنوانك على {net}",
  "wallet.requestWithdraw": "طلب سحب {amount}",
  "wallet.progressEmpty": "لا شيء قيد التنفيذ. تظهر الإيداعات والسحوبات وحجوزات الإسكرو هنا.",
  "wallet.depositsEmpty": "لا إيداعات بعد.",
  "wallet.withdrawalsEmpty": "لا سحوبات بعد.",
  "wallet.refundsEmpty": "لا مبالغ مستردة بعد.",
  "wallet.activityEmpty": "يظهر النشاط عند حركة الأموال — إيداع وسحب وحجز وصرف واسترداد.",
  "wallet.cancel": "إلغاء",
  "wallet.needHelp": "تحتاج مساعدة في الدفع؟ تواصل مع الإسكرو",
  "wallet.confirmations": "تأكيدات"
};

const zh: Partial<Dict> = {
  "nav.signup": "注册",
  "listing.yourName": "你的名字",
  "listing.yourEmail": "你的邮箱",
  "help.chatEscrow": "与托管客服聊天",
  "help.chatEscrowSub": "只和托管客服聊，卖家不在这个房间。",
  "help.startEscrowChat": "开始托管聊天",
  "help.firstMessage": "需要什么帮助？",
  "help.messagePlaceholder": "写下问题（订单号、支付网络…）",
  "cat.youtube": "YouTube",
  "cat.facebook": "Facebook",
  "cat.tiktok": "TikTok",
  "cat.instagram": "Instagram",
  "cat.x": "X（推特）",
  "cat.ai": "AI 工具",
  "cat.freelance": "自由职业服务",
  "cat.other": "订阅及其他",
  "card.soldBy": "由 SocialsFlip 出售",
  "card.monetized": "已变现",
  "card.notMonetized": "未变现",
  "card.noReviews": "还没有评价",
  "card.official": "官方商店",
  "card.seller": "卖家",
  "card.listing": "个商品",
  "card.listings": "个商品",
  "chat.fab": "聊天",
  "chat.withEscrow": "与托管客服聊天",
  "chat.myChats": "我的聊天",
  "listings.freelanceIntro": "自由职业服务 — YouTube 剪辑、Instagram 增长、AI 搭建等。买家付托管，交付在聊天里完成。",
  "nav.home": "首页",
  "nav.listings": "商品",
  "nav.sellers": "卖家",
  "nav.createDeal": "创建交易",
  "nav.sell": "出售",
  "nav.chats": "聊天",
  "nav.orders": "订单",
  "nav.blog": "博客",
  "nav.login": "登录",
  "nav.logout": "退出",
  "nav.language": "语言",
  "home.kicker": "托管保护的市场",
  "home.headline": "放心购买社交账号、服务与工具。",
  "home.sub": "将 USDT（TRC20/BEP20）支付到托管。确认交付前与卖家和管理员聊天。",
  "home.search": "在本页搜索",
  "home.searchBtn": "搜索",
  "home.browse": "浏览",
  "home.listings": "商品",
  "home.sellers": "卖家",
  "home.all": "全部",
  "common.available": "可售",
  "common.soldOut": "售罄",
  "common.loading": "加载中…",
  "listing.startEscrow": "开始托管交易",
  "listing.buyNow": "立即购买 / 开始托管",
  "listing.stockLabel": "可用库存",
  "listing.quantity": "数量",
  "listing.qtyOver": "您选择的数量超过了可用库存。",
  "listing.each": "每件",
  "deal.escrowPay": "托管加密支付",
  "deal.iPaid": "我已付款",
  "deal.chat": "交易聊天",
  "createDeal.title": "创建交易链接",
  "createDeal.create": "创建交易并获取链接",
  "offer.payEscrow": "支付托管并打开聊天",
  "orders.title": "追踪订单",
  "blog.title": "博客",
  "seo.title": "SocialsFlip：购买社交媒体账号、服务与工具",
  "seo.description":
    "托管保护的社交市场。使用 USDT TRC20/BEP20 支付——资金保管至交付完成。",
  "notif.title": "通知",
  "notif.markAll": "全部标为已读",
  "notif.empty": "暂无通知。",
  "notif.open": "打开",
  "notif.dismiss": "关闭",
  "notif.prefsTitle": "提醒方式",
  "notif.prefsHint": "选择浏览网站时如何获知交易动态。铃铛收件箱会始终安静地保存记录。",
  "notif.styleOnscreen": "在线时屏幕提醒",
  "notif.styleOnscreenHint": "有新动态时显示简短提示。",
  "notif.styleInbox": "仅收件箱",
  "notif.styleInboxHint": "安静模式 — 新项目只出现在通知铃中。",
  "notif.soundToggle": "屏幕提醒时播放轻柔提示音",
  "deal.deliveredTitle": "卖家已标记交付",
  "deal.deliveredHint": "收到后点击下方。交易会立即完成。卖家结算需管理员批准。",
  "deal.iReceivedIt": "我已收到",
  "deal.completePayoutPending": "交易已完成。卖家结算待管理员批准 — 不会自动入账。",
  "deal.completePayoutDone": "交易已完成。管理员已批准卖家结算。",
  "deals.stepPay": "在交易室付款",
  "deals.stepWaitDelivery": "等待交付",
  "deals.stepConfirm": "点击「我已收到」",
  "deals.stepReview": "留下评价",
  "wallet.title": "钱包",
  "wallet.back": "← 返回",
  "wallet.available": "可用余额",
  "wallet.watchingHeld": "监听中 {pendingDeposit} · 提现冻结 {pendingWithdraw}",
  "wallet.deposit": "充值",
  "wallet.withdraw": "提现",
  "wallet.tabOverview": "总览",
  "wallet.tabProgress": "进行中",
  "wallet.tabDeposits": "充值",
  "wallet.tabWithdrawals": "提现",
  "wallet.tabRefunds": "退款",
  "wallet.tabActivity": "全部动态",
  "wallet.depositLane": "充值通道",
  "wallet.networkGroup": "USDT 网络",
  "wallet.active": "使用中",
  "wallet.open": "打开",
  "wallet.notSet": "未设置",
  "wallet.trcOnly": "仅 Tron",
  "wallet.bepOnly": "仅 BNB Smart Chain",
  "wallet.trcReady": "TRC20 地址尚未就绪。",
  "wallet.bepReady": "BEP20 地址尚未就绪。",
  "wallet.depositWindow": "{net} 充值窗口",
  "wallet.autoCredit": "{detail} · 确认后自动入账",
  "wallet.sendHere": "将 USDT 发送到这里 · {net}",
  "wallet.amountDeposit": "充值金额（USDT）",
  "wallet.watchDeposit": "监听 {net} 充值",
  "wallet.watchingNet": "正在监听 {net}。最佳匹配金额：",
  "wallet.copied": "已复制",
  "wallet.copyAmount": "复制金额",
  "wallet.withdrawHint": "提现会立即冻结余额，托管随后向你的地址发送 USDT。状态在「提现 / 进行中」查看。",
  "wallet.network": "网络",
  "wallet.amountUsdt": "金额（USDT）",
  "wallet.yourAddress": "你的 {net} 地址",
  "wallet.requestWithdraw": "申请提现 {amount}",
  "wallet.progressEmpty": "暂无进行中的项目。充值、提现与托管冻结会显示在这里。",
  "wallet.depositsEmpty": "暂无充值。",
  "wallet.withdrawalsEmpty": "暂无提现。",
  "wallet.refundsEmpty": "暂无退款或返还。",
  "wallet.activityEmpty": "资金变动会出现在这里 — 充值、提现、托管、结算与退款。",
  "wallet.cancel": "取消",
  "wallet.needHelp": "付款需要帮助？联系托管",
  "wallet.confirmations": "次确认"
};

const ja: Partial<Dict> = {
  "nav.signup": "登録",
  "listing.yourName": "お名前",
  "listing.yourEmail": "メール",
  "help.chatEscrow": "エスクローとチャット",
  "help.chatEscrowSub": "出品者なしで、エスクローとだけ話します。",
  "help.startEscrowChat": "エスクローチャットを開始",
  "help.firstMessage": "何をお手伝いしましょうか？",
  "help.messagePlaceholder": "内容を書いてください（注文番号、支払いネットワーク…）",
  "cat.youtube": "YouTube",
  "cat.facebook": "Facebook",
  "cat.tiktok": "TikTok",
  "cat.instagram": "Instagram",
  "cat.x": "X（ツイッター）",
  "cat.ai": "AIツール",
  "cat.freelance": "フリーランスサービス",
  "cat.other": "サブスクとその他",
  "card.soldBy": "SocialsFlipが販売",
  "card.monetized": "収益化済み",
  "card.notMonetized": "未収益化",
  "card.noReviews": "まだレビューはありません",
  "card.official": "公式ストア",
  "card.seller": "出品者",
  "card.listing": "件",
  "card.listings": "件",
  "chat.fab": "チャット",
  "chat.withEscrow": "エスクローとチャット",
  "chat.myChats": "自分のチャット",
  "listings.freelanceIntro": "フリーランスサービス — YouTube編集、Instagram成長、AI構築など。支払いはエスクロー、納品はチャットです。",
  "nav.home": "ホーム",
  "nav.listings": "出品",
  "nav.sellers": "出品者",
  "nav.createDeal": "取引を作成",
  "nav.sell": "販売",
  "nav.chats": "チャット",
  "nav.orders": "注文",
  "nav.blog": "ブログ",
  "nav.login": "ログイン",
  "nav.logout": "ログアウト",
  "nav.language": "言語",
  "home.kicker": "エスクロー保護マーケット",
  "home.headline": "ソーシャルアカウント・サービス・ツールを安心して購入。",
  "home.sub":
    "USDT（TRC20/BEP20）をエスクローへ。納品確認まで出品者と管理者とチャット。",
  "home.search": "このページで検索",
  "home.searchBtn": "検索",
  "home.browse": "見る",
  "home.listings": "出品",
  "home.sellers": "出品者",
  "home.all": "すべて",
  "common.available": "在庫あり",
  "common.soldOut": "売り切れ",
  "common.loading": "読み込み中…",
  "listing.startEscrow": "エスクロー取引を開始",
  "listing.buyNow": "購入 / エスクロー開始",
  "listing.stockLabel": "在庫",
  "listing.quantity": "数量",
  "listing.qtyOver": "在庫数より多く選択しています。",
  "listing.each": "1件あたり",
  "deal.escrowPay": "エスクロー暗号決済",
  "deal.iPaid": "支払い済み",
  "deal.chat": "取引チャット",
  "createDeal.title": "取引リンクを作成",
  "createDeal.create": "取引を作成してリンク取得",
  "offer.payEscrow": "エスクロー支払い＆チャット開始",
  "orders.title": "注文を追跡",
  "blog.title": "ブログ",
  "seo.title": "SocialsFlip：SNSアカウント・サービス・ツール購入",
  "seo.description":
    "エスクロー保護のSNSマーケット。USDT TRC20/BEP20で支払い—納品まで資金を保管。",
  "notif.title": "通知",
  "notif.markAll": "すべて既読",
  "notif.empty": "通知はまだありません。",
  "notif.open": "開く",
  "notif.dismiss": "閉じる",
  "notif.prefsTitle": "通知スタイル",
  "notif.prefsHint": "閲覧中の取引アクティビティをどう知らせるか選べます。ベルの受信箱には常に静かに残ります。",
  "notif.styleOnscreen": "オンライン時に画面表示",
  "notif.styleOnscreenHint": "動きがあれば短いトーストを表示します。",
  "notif.styleInbox": "受信箱のみ",
  "notif.styleInboxHint": "静音モード — 新しい項目は通知ベルにだけ表示されます。",
  "notif.soundToggle": "画面通知と一緒にやさしいチャイムを鳴らす",
  "deal.deliveredTitle": "注文が納品済みになりました",
  "deal.deliveredHint": "受け取ったら下をタップ。取引はすぐ完了します。出品者への支払いは管理者承認待ちです。",
  "deal.iReceivedIt": "受け取りました",
  "deal.completePayoutPending": "取引完了。出品者支払いを管理者承認待ち — 自動入金されません。",
  "deal.completePayoutDone": "取引完了。管理者が出品者支払いを承認しました。",
  "deals.stepPay": "取引ルームで支払い",
  "deals.stepWaitDelivery": "納品待ち",
  "deals.stepConfirm": "「受け取りました」をタップ",
  "deals.stepReview": "レビューを書く",
  "wallet.title": "ウォレット",
  "wallet.back": "← 戻る",
  "wallet.available": "利用可能残高",
  "wallet.watchingHeld": "監視中 {pendingDeposit} · 出金保留 {pendingWithdraw}",
  "wallet.deposit": "入金",
  "wallet.withdraw": "出金",
  "wallet.tabOverview": "概要",
  "wallet.tabProgress": "進行中",
  "wallet.tabDeposits": "入金",
  "wallet.tabWithdrawals": "出金",
  "wallet.tabRefunds": "返金",
  "wallet.tabActivity": "すべての履歴",
  "wallet.depositLane": "入金レーン",
  "wallet.networkGroup": "USDT ネットワーク",
  "wallet.active": "使用中",
  "wallet.open": "開く",
  "wallet.notSet": "未設定",
  "wallet.trcOnly": "Tron のみ",
  "wallet.bepOnly": "BNB Smart Chain のみ",
  "wallet.trcReady": "TRC20 アドレスはまだ準備できていません。",
  "wallet.bepReady": "BEP20 アドレスはまだ準備できていません。",
  "wallet.depositWindow": "{net} 入金ウィンドウ",
  "wallet.autoCredit": "{detail} · 確認後に自動入金",
  "wallet.sendHere": "USDT をここに送る · {net}",
  "wallet.amountDeposit": "入金額（USDT）",
  "wallet.watchDeposit": "{net} 入金を監視",
  "wallet.watchingNet": "{net} を監視中。最適マッチ金額:",
  "wallet.copied": "コピー済み",
  "wallet.copyAmount": "金額をコピー",
  "wallet.withdrawHint": "出金は残高を即時保留し、エスクローが USDT を送金します。状態は出金／進行中で確認できます。",
  "wallet.network": "ネットワーク",
  "wallet.amountUsdt": "金額（USDT）",
  "wallet.yourAddress": "あなたの {net} アドレス",
  "wallet.requestWithdraw": "{amount} の出金を申請",
  "wallet.progressEmpty": "進行中の項目はありません。入金・出金・エスクロー保留がここに表示されます。",
  "wallet.depositsEmpty": "入金はまだありません。",
  "wallet.withdrawalsEmpty": "出金はまだありません。",
  "wallet.refundsEmpty": "返金・返還はまだありません。",
  "wallet.activityEmpty": "入金・出金・エスクロー・支払い・返金があるとここに表示されます。",
  "wallet.cancel": "キャンセル",
  "wallet.needHelp": "支払いでお困りですか？エスクローに連絡",
  "wallet.confirmations": "確認"
};

const ru: Partial<Dict> = {
  "nav.signup": "Регистрация",
  "listing.yourName": "Ваше имя",
  "listing.yourEmail": "Ваш email",
  "help.chatEscrow": "Чат с эскроу",
  "help.chatEscrowSub": "Только с эскроу, без продавца.",
  "help.startEscrowChat": "Начать чат с эскроу",
  "help.firstMessage": "Чем помочь?",
  "help.messagePlaceholder": "Опишите вопрос (номер заказа, сеть оплаты…)",
  "cat.youtube": "YouTube",
  "cat.facebook": "Facebook",
  "cat.tiktok": "TikTok",
  "cat.instagram": "Instagram",
  "cat.x": "X (Твиттер)",
  "cat.ai": "ИИ-инструменты",
  "cat.freelance": "Фриланс-услуги",
  "cat.other": "Подписки и другое",
  "card.soldBy": "Продаёт SocialsFlip",
  "card.monetized": "Монетизирован",
  "card.notMonetized": "Без монетизации",
  "card.noReviews": "Отзывов пока нет",
  "card.official": "Официальный магазин",
  "card.seller": "Продавец",
  "card.listing": "объявление",
  "card.listings": "объявлений",
  "chat.fab": "Чат",
  "chat.withEscrow": "Чат с эскроу",
  "chat.myChats": "Мои чаты",
  "listings.freelanceIntro": "Фриланс-услуги — монтаж YouTube, рост Instagram, настройка ИИ и другое. Покупатель платит в эскроу, сдача в чате.",
  "nav.home": "Главная",
  "nav.listings": "Объявления",
  "nav.sellers": "Продавцы",
  "nav.createDeal": "Создать сделку",
  "nav.sell": "Продать",
  "nav.chats": "Чаты",
  "nav.orders": "Заказы",
  "nav.blog": "Блог",
  "nav.login": "Войти",
  "nav.logout": "Выйти",
  "nav.language": "Язык",
  "home.kicker": "Маркетплейс с эскроу",
  "home.headline": "Покупайте соцсчета, услуги и инструменты безопасно.",
  "home.sub":
    "Платите USDT (TRC20/BEP20) на эскроу. Общайтесь с продавцом и админом до подтверждения.",
  "home.search": "Поиск на этой странице",
  "home.searchBtn": "Искать",
  "home.browse": "Обзор",
  "home.listings": "Объявления",
  "home.sellers": "Продавцы",
  "home.all": "Все",
  "common.available": "в наличии",
  "common.soldOut": "Нет в наличии",
  "common.loading": "Загрузка…",
  "listing.startEscrow": "Начать эскроу-сделку",
  "listing.buyNow": "Купить / Начать эскроу",
  "listing.stockLabel": "Доступный запас",
  "listing.quantity": "Количество",
  "listing.qtyOver": "Вы выбираете больше, чем есть в наличии.",
  "listing.each": "за шт.",
  "deal.escrowPay": "Крипто-оплата в эскроу",
  "deal.iPaid": "Я оплатил",
  "deal.chat": "Чат сделки",
  "createDeal.title": "Создать ссылку на сделку",
  "createDeal.create": "Создать сделку и получить ссылку",
  "offer.payEscrow": "Оплатить эскроу и открыть чат",
  "orders.title": "Отследить заказ",
  "blog.title": "Блог",
  "seo.title": "SocialsFlip: покупка соцаккаунтов, услуг и инструментов",
  "seo.description":
    "Маркетплейс с эскроу. Оплата USDT TRC20/BEP20 — средства удерживаются до передачи.",
  "notif.title": "Уведомления",
  "notif.markAll": "Прочитать все",
  "notif.empty": "Пока нет уведомлений.",
  "notif.open": "Открыть",
  "notif.dismiss": "Закрыть",
  "notif.prefsTitle": "Стиль оповещений",
  "notif.prefsHint": "Выберите, как узнавать об активности сделок во время просмотра. В колокольчике всегда тихий архив.",
  "notif.styleOnscreen": "На экране онлайн",
  "notif.styleOnscreenHint": "Короткий тост при новой активности на сайте.",
  "notif.styleInbox": "Только входящие",
  "notif.styleInboxHint": "Тихий режим — новые пункты только в колокольчике.",
  "notif.soundToggle": "Тихий сигнал вместе с экранными оповещениями",
  "deal.deliveredTitle": "Заказ отмечен как доставленный",
  "deal.deliveredHint": "Нажмите ниже, когда получите. Сделка завершится сразу. Выплата продавцу — после одобрения админа.",
  "deal.iReceivedIt": "Я получил(а)",
  "deal.completePayoutPending": "Сделка завершена. Выплата продавцу ждёт одобрения админа — без автозачисления.",
  "deal.completePayoutDone": "Сделка завершена. Админ одобрил выплату продавцу.",
  "deals.stepPay": "Оплатите в комнате сделки",
  "deals.stepWaitDelivery": "Ожидание доставки",
  "deals.stepConfirm": "Нажмите «Я получил(а)»",
  "deals.stepReview": "Оставьте отзыв",
  "wallet.title": "Кошелёк",
  "wallet.back": "← Назад",
  "wallet.available": "Доступный баланс",
  "wallet.watchingHeld": "Ожидание {pendingDeposit} · Удержано на вывод {pendingWithdraw}",
  "wallet.deposit": "Пополнить",
  "wallet.withdraw": "Вывести",
  "wallet.tabOverview": "Обзор",
  "wallet.tabProgress": "В процессе",
  "wallet.tabDeposits": "Пополнения",
  "wallet.tabWithdrawals": "Выводы",
  "wallet.tabRefunds": "Возвраты",
  "wallet.tabActivity": "Вся активность",
  "wallet.depositLane": "Канал пополнения",
  "wallet.networkGroup": "Сеть USDT",
  "wallet.active": "Активно",
  "wallet.open": "Открыть",
  "wallet.notSet": "Не задано",
  "wallet.trcOnly": "Только Tron",
  "wallet.bepOnly": "Только BNB Smart Chain",
  "wallet.trcReady": "Адрес TRC20 ещё не готов.",
  "wallet.bepReady": "Адрес BEP20 ещё не готов.",
  "wallet.depositWindow": "Окно пополнения {net}",
  "wallet.autoCredit": "{detail} · автозачисление после подтверждений",
  "wallet.sendHere": "Отправьте USDT сюда · {net}",
  "wallet.amountDeposit": "Сумма пополнения (USDT)",
  "wallet.watchDeposit": "Следить за пополнением {net}",
  "wallet.watchingNet": "Следим за {net}. Лучшая сумма:",
  "wallet.copied": "Скопировано",
  "wallet.copyAmount": "Копировать сумму",
  "wallet.withdrawHint": "Вывод сразу удерживает баланс, затем эскроу отправляет USDT на ваш адрес. Статус — во вкладках Выводы / В процессе.",
  "wallet.network": "Сеть",
  "wallet.amountUsdt": "Сумма (USDT)",
  "wallet.yourAddress": "Ваш адрес {net}",
  "wallet.requestWithdraw": "Запросить вывод {amount}",
  "wallet.progressEmpty": "Ничего в процессе. Здесь появятся пополнения, выводы и холды эскроу.",
  "wallet.depositsEmpty": "Пополнений пока нет.",
  "wallet.withdrawalsEmpty": "Выводов пока нет.",
  "wallet.refundsEmpty": "Возвратов пока нет.",
  "wallet.activityEmpty": "Активность появляется при движении средств — пополнения, выводы, холды, выплаты и возвраты.",
  "wallet.cancel": "Отмена",
  "wallet.needHelp": "Нужна помощь с оплатой? Свяжитесь с эскроу",
  "wallet.confirmations": "подтверждений"
};

const fil: Partial<Dict> = {
  "nav.signup": "Mag-sign up",
  "listing.yourName": "Pangalan",
  "listing.yourEmail": "Email",
  "help.chatEscrow": "Chat sa Escrow",
  "help.chatEscrowSub": "Diretsong chat sa escrow lang, walang seller.",
  "help.startEscrowChat": "Simulan ang chat sa escrow",
  "help.firstMessage": "Paano kami makakatulong?",
  "help.messagePlaceholder": "Ilarawan ang issue (order #, payment network…)",
  "cat.youtube": "YouTube",
  "cat.facebook": "Facebook",
  "cat.tiktok": "TikTok",
  "cat.instagram": "Instagram",
  "cat.x": "X (Twitter)",
  "cat.ai": "AI Tools",
  "cat.freelance": "Freelance Services",
  "cat.other": "Subscriptions at iba",
  "card.soldBy": "Binebenta ng SocialsFlip",
  "card.monetized": "Monetized",
  "card.notMonetized": "Hindi monetized",
  "card.noReviews": "Wala pang review",
  "card.official": "Opisyal na tindahan",
  "card.seller": "Seller",
  "card.listing": "listing",
  "card.listings": "listings",
  "chat.fab": "Chat",
  "chat.withEscrow": "Chat sa Escrow",
  "chat.myChats": "Mga chat ko",
  "listings.freelanceIntro": "Freelance services — YouTube editing, Instagram growth, AI setup, at iba pa. Escrow ang bayad; sa chat ang delivery.",
  "nav.home": "Home",
  "nav.listings": "Mga listing",
  "nav.sellers": "Mga seller",
  "nav.createDeal": "Gumawa ng deal",
  "nav.sell": "Magbenta",
  "nav.chats": "Mga chat",
  "nav.orders": "Mga order",
  "nav.blog": "Blog",
  "nav.login": "Mag-login",
  "nav.logout": "Mag-logout",
  "nav.language": "Wika",
  "home.kicker": "Marketplace na protektado ng escrow",
  "home.headline": "Bumili ng social accounts, services at tools nang ligtas.",
  "home.sub":
    "Magbayad ng USDT (TRC20/BEP20) sa escrow. Makipag-chat sa seller at admin hanggang ma-confirm ang delivery.",
  "home.search": "Maghanap sa page na ito",
  "home.searchBtn": "Hanapin",
  "home.browse": "Mag-browse",
  "home.listings": "Mga listing",
  "home.sellers": "Mga seller",
  "home.all": "Lahat",
  "common.available": "available",
  "common.soldOut": "Sold out",
  "common.loading": "Naglo-load…",
  "listing.startEscrow": "Simulan ang Escrow Deal",
  "listing.buyNow": "Bumili / Simulan ang Escrow",
  "listing.stockLabel": "Available stock",
  "listing.quantity": "Dami",
  "listing.qtyOver": "Mas mataas ang pinili mo kaysa sa available na stock.",
  "listing.each": "bawat isa",
  "deal.escrowPay": "Escrow crypto payment",
  "deal.iPaid": "Nagbayad na ako",
  "deal.chat": "Deal chat",
  "createDeal.title": "Gumawa ng deal link",
  "createDeal.create": "Gumawa ng deal at kunin ang link",
  "offer.payEscrow": "Magbayad sa escrow at buksan ang chat",
  "orders.title": "I-track ang order",
  "blog.title": "Blog",
  "seo.title": "SocialsFlip: Bumili ng Social Media Accounts, Services at Tools",
  "seo.description":
    "Escrow-protected marketplace. Magbayad ng USDT TRC20/BEP20 — hawak ang bayad hanggang delivery.",
  "notif.title": "Mga notification",
  "notif.markAll": "Markahan lahat bilang nabasa",
  "notif.empty": "Wala pang notification.",
  "notif.open": "Buksan",
  "notif.dismiss": "Isara",
  "notif.prefsTitle": "Estilo ng alert",
  "notif.prefsHint": "Piliin kung paano malalaman ang deal activity habang nagba-browse. Tahimik pa rin ang history sa bell inbox.",
  "notif.styleOnscreen": "On-screen kapag online",
  "notif.styleOnscreenHint": "Magpakita ng maikling toast kapag may nangyari sa site.",
  "notif.styleInbox": "Inbox lang",
  "notif.styleInboxHint": "Quiet mode — sa notification bell lang lalabas ang bago.",
  "notif.soundToggle": "Magpatugtog ng malumanay na chime kasama ang on-screen alerts",
  "deal.deliveredTitle": "Na-mark na delivered ang order",
  "deal.deliveredHint": "I-tap sa ibaba kapag natanggap mo na. Agad magiging complete ang deal. Ang payout ng seller ay naghihintay ng admin approval.",
  "deal.iReceivedIt": "Natanggap ko na",
  "deal.completePayoutPending": "Complete na ang deal. Nakabinbin ang seller payout sa admin — hindi auto-credit.",
  "deal.completePayoutDone": "Complete na ang deal. Inaprubahan ng admin ang seller payout.",
  "deals.stepPay": "Magbayad sa deal room",
  "deals.stepWaitDelivery": "Naghihintay ng delivery",
  "deals.stepConfirm": "I-tap ang Natanggap ko na",
  "deals.stepReview": "Mag-iwan ng review",
  "wallet.title": "Wallet",
  "wallet.back": "← Bumalik",
  "wallet.available": "Available na balance",
  "wallet.watchingHeld": "Binabantayan {pendingDeposit} · Hold para sa withdrawals {pendingWithdraw}",
  "wallet.deposit": "Deposit",
  "wallet.withdraw": "Withdraw",
  "wallet.tabOverview": "Overview",
  "wallet.tabProgress": "In progress",
  "wallet.tabDeposits": "Deposits",
  "wallet.tabWithdrawals": "Withdrawals",
  "wallet.tabRefunds": "Refunds",
  "wallet.tabActivity": "Lahat ng activity",
  "wallet.depositLane": "Deposit lane",
  "wallet.networkGroup": "USDT network",
  "wallet.active": "Aktibo",
  "wallet.open": "Buksan",
  "wallet.notSet": "Hindi pa naka-set",
  "wallet.trcOnly": "Tron lang",
  "wallet.bepOnly": "BNB Smart Chain lang",
  "wallet.trcReady": "Hindi pa ready ang TRC20 address.",
  "wallet.bepReady": "Hindi pa ready ang BEP20 address.",
  "wallet.depositWindow": "{net} deposit window",
  "wallet.autoCredit": "{detail} · auto-credit pagkatapos ng confirmations",
  "wallet.sendHere": "Ipadala ang USDT dito · {net}",
  "wallet.amountDeposit": "Halagang ide-deposit (USDT)",
  "wallet.watchDeposit": "Bantayan ang {net} deposit",
  "wallet.watchingNet": "Binabantayan ang {net}. Best-match na amount:",
  "wallet.copied": "Nakopya",
  "wallet.copyAmount": "Kopyahin ang amount",
  "wallet.withdrawHint": "Agad na hohold ang balance sa withdrawal, tapos magpapadala ang escrow ng USDT sa address mo. Tingnan ang status sa Withdrawals / In progress.",
  "wallet.network": "Network",
  "wallet.amountUsdt": "Halaga (USDT)",
  "wallet.yourAddress": "Iyong {net} address",
  "wallet.requestWithdraw": "Humiling ng {amount} withdrawal",
  "wallet.progressEmpty": "Walang in progress. Lilitaw dito ang deposits, withdrawals, at escrow holds.",
  "wallet.depositsEmpty": "Wala pang deposits.",
  "wallet.withdrawalsEmpty": "Wala pang withdrawals.",
  "wallet.refundsEmpty": "Wala pang refunds o returns.",
  "wallet.activityEmpty": "Lilitaw ang activity kapag may galaw ng pera — deposits, withdrawals, escrow, payouts, at refunds.",
  "wallet.cancel": "Cancel",
  "wallet.needHelp": "Kailangan ng tulong sa bayad? Makipag-ugnayan sa escrow",
  "wallet.confirmations": "confirmations"
};

const de: Partial<Dict> = {
  "nav.signup": "Registrieren",
  "listing.yourName": "Ihr Name",
  "listing.yourEmail": "Ihre E-Mail",
  "help.chatEscrow": "Chat mit Escrow",
  "help.chatEscrowSub": "Nur mit dem Escrow, ohne Verkäufer.",
  "help.startEscrowChat": "Escrow-Chat starten",
  "help.firstMessage": "Wobei können wir helfen?",
  "help.messagePlaceholder": "Problem beschreiben (Bestellnr., Zahlungsnetzwerk…)",
  "cat.youtube": "YouTube",
  "cat.facebook": "Facebook",
  "cat.tiktok": "TikTok",
  "cat.instagram": "Instagram",
  "cat.x": "X (Twitter)",
  "cat.ai": "KI-Tools",
  "cat.freelance": "Freelance-Dienste",
  "cat.other": "Abos und mehr",
  "card.soldBy": "Verkauft von SocialsFlip",
  "card.monetized": "Monetarisiert",
  "card.notMonetized": "Nicht monetarisiert",
  "card.noReviews": "Noch keine Bewertungen",
  "card.official": "Offizieller Shop",
  "card.seller": "Verkäufer",
  "card.listing": "Angebot",
  "card.listings": "Angebote",
  "chat.fab": "Chat",
  "chat.withEscrow": "Chat mit Escrow",
  "chat.myChats": "Meine Chats",
  "listings.freelanceIntro": "Freelance-Dienste — YouTube-Schnitt, Instagram-Wachstum, KI-Setup und mehr. Käufer zahlen in Escrow, Lieferung im Chat.",
  "nav.home": "Start",
  "nav.listings": "Angebote",
  "nav.sellers": "Verkäufer",
  "nav.createDeal": "Deal erstellen",
  "nav.sell": "Verkaufen",
  "nav.chats": "Chats",
  "nav.orders": "Bestellungen",
  "nav.blog": "Blog",
  "nav.login": "Anmelden",
  "nav.logout": "Abmelden",
  "nav.language": "Sprache",
  "home.kicker": "Treuhand-geschützter Marktplatz",
  "home.headline": "Social-Accounts, Services & Tools sicher kaufen.",
  "home.sub":
    "Zahlen Sie USDT (TRC20/BEP20) in Escrow. Chatten Sie mit Verkäufer und Admin bis zur Lieferung.",
  "home.search": "Auf dieser Seite suchen",
  "home.searchBtn": "Suchen",
  "home.browse": "Stöbern",
  "home.listings": "Angebote",
  "home.sellers": "Verkäufer",
  "home.all": "Alle",
  "common.available": "verfügbar",
  "common.soldOut": "Ausverkauft",
  "common.loading": "Lädt…",
  "listing.startEscrow": "Escrow-Deal starten",
  "listing.buyNow": "Jetzt kaufen / Escrow starten",
  "listing.stockLabel": "Verfügbarer Bestand",
  "listing.quantity": "Menge",
  "listing.qtyOver": "Sie wählen mehr als den verfügbaren Bestand.",
  "listing.each": "pro Stück",
  "deal.escrowPay": "Escrow-Krypto-Zahlung",
  "deal.iPaid": "Ich habe bezahlt",
  "deal.chat": "Deal-Chat",
  "createDeal.title": "Deal-Link erstellen",
  "createDeal.create": "Deal erstellen & Link holen",
  "offer.payEscrow": "Escrow zahlen & Chat öffnen",
  "orders.title": "Bestellung verfolgen",
  "blog.title": "Blog",
  "seo.title": "SocialsFlip: Social-Accounts, Services und Tools kaufen",
  "seo.description":
    "Escrow-geschützter Marktplatz. Zahlen Sie USDT TRC20/BEP20 — Gelder bis zur Lieferung verwahrt.",
  "notif.title": "Benachrichtigungen",
  "notif.markAll": "Alle als gelesen",
  "notif.empty": "Noch keine Benachrichtigungen.",
  "notif.open": "Öffnen",
  "notif.dismiss": "Schließen",
  "notif.prefsTitle": "Benachrichtigungsstil",
  "notif.prefsHint": "Wählen Sie, wie Sie während des Surfens über Deal-Aktivität informiert werden. Der Glocken-Posteingang speichert immer eine ruhige Historie.",
  "notif.styleOnscreen": "Am Bildschirm online",
  "notif.styleOnscreenHint": "Kurzer Toast bei neuer Aktivität auf der Seite.",
  "notif.styleInbox": "Nur Posteingang",
  "notif.styleInboxHint": "Ruhemodus — neue Einträge nur in der Benachrichtigungsglocke.",
  "notif.soundToggle": "Leisen Ton bei Bildschirm-Hinweisen abspielen",
  "deal.deliveredTitle": "Bestellung als geliefert markiert",
  "deal.deliveredHint": "Tippen Sie unten, wenn Sie es haben. Der Deal wird sofort abgeschlossen. Die Verkäuferauszahlung wartet auf Admin-Freigabe.",
  "deal.iReceivedIt": "Ich habe es erhalten",
  "deal.completePayoutPending": "Deal abgeschlossen. Verkäuferauszahlung wartet auf Admin — kein Auto-Gutschrift.",
  "deal.completePayoutDone": "Deal abgeschlossen. Admin hat die Verkäuferauszahlung freigegeben.",
  "deals.stepPay": "Im Deal-Raum bezahlen",
  "deals.stepWaitDelivery": "Warte auf Lieferung",
  "deals.stepConfirm": "„Ich habe es erhalten“ tippen",
  "deals.stepReview": "Bewertung hinterlassen",
  "wallet.title": "Wallet",
  "wallet.back": "← Zurück",
  "wallet.available": "Verfügbares Guthaben",
  "wallet.watchingHeld": "Überwacht {pendingDeposit} · Für Auszahlungen gehalten {pendingWithdraw}",
  "wallet.deposit": "Einzahlen",
  "wallet.withdraw": "Auszahlen",
  "wallet.tabOverview": "Übersicht",
  "wallet.tabProgress": "In Bearbeitung",
  "wallet.tabDeposits": "Einzahlungen",
  "wallet.tabWithdrawals": "Auszahlungen",
  "wallet.tabRefunds": "Rückerstattungen",
  "wallet.tabActivity": "Alle Aktivitäten",
  "wallet.depositLane": "Einzahlungskanal",
  "wallet.networkGroup": "USDT-Netzwerk",
  "wallet.active": "Aktiv",
  "wallet.open": "Öffnen",
  "wallet.notSet": "Nicht gesetzt",
  "wallet.trcOnly": "Nur Tron",
  "wallet.bepOnly": "Nur BNB Smart Chain",
  "wallet.trcReady": "TRC20-Adresse ist noch nicht bereit.",
  "wallet.bepReady": "BEP20-Adresse ist noch nicht bereit.",
  "wallet.depositWindow": "{net}-Einzahlungsfenster",
  "wallet.autoCredit": "{detail} · Auto-Gutschrift nach Bestätigungen",
  "wallet.sendHere": "USDT hierher senden · {net}",
  "wallet.amountDeposit": "Einzahlungsbetrag (USDT)",
  "wallet.watchDeposit": "{net}-Einzahlung überwachen",
  "wallet.watchingNet": "Überwache {net}. Beste Match-Summe:",
  "wallet.copied": "Kopiert",
  "wallet.copyAmount": "Betrag kopieren",
  "wallet.withdrawHint": "Auszahlungen halten Ihr Guthaben sofort, dann sendet Escrow USDT an Ihre Adresse. Status unter Auszahlungen / In Bearbeitung.",
  "wallet.network": "Netzwerk",
  "wallet.amountUsdt": "Betrag (USDT)",
  "wallet.yourAddress": "Ihre {net}-Adresse",
  "wallet.requestWithdraw": "Auszahlung {amount} anfordern",
  "wallet.progressEmpty": "Nichts in Bearbeitung. Einzahlungen, Auszahlungen und Escrow-Holds erscheinen hier.",
  "wallet.depositsEmpty": "Noch keine Einzahlungen.",
  "wallet.withdrawalsEmpty": "Noch keine Auszahlungen.",
  "wallet.refundsEmpty": "Noch keine Rückerstattungen.",
  "wallet.activityEmpty": "Aktivität erscheint bei Geldbewegungen — Einzahlungen, Auszahlungen, Escrow, Auszahlungen und Rückerstattungen.",
  "wallet.cancel": "Abbrechen",
  "wallet.needHelp": "Hilfe bei einer Zahlung? Escrow kontaktieren",
  "wallet.confirmations": "Bestätigungen"
};

const fr: Partial<Dict> = {
  "nav.signup": "Inscription",
  "listing.yourName": "Votre nom",
  "listing.yourEmail": "Votre e-mail",
  "help.chatEscrow": "Chat avec l’escrow",
  "help.chatEscrowSub": "Discussion directe avec l’escrow, sans le vendeur.",
  "help.startEscrowChat": "Démarrer le chat escrow",
  "help.firstMessage": "Comment pouvons-nous aider ?",
  "help.messagePlaceholder": "Décrivez le problème (n° de commande, réseau…)",
  "cat.youtube": "YouTube",
  "cat.facebook": "Facebook",
  "cat.tiktok": "TikTok",
  "cat.instagram": "Instagram",
  "cat.x": "X (Twitter)",
  "cat.ai": "Outils IA",
  "cat.freelance": "Services freelance",
  "cat.other": "Abonnements et autres",
  "card.soldBy": "Vendu par SocialsFlip",
  "card.monetized": "Monétisé",
  "card.notMonetized": "Non monétisé",
  "card.noReviews": "Pas encore d’avis",
  "card.official": "Boutique officielle",
  "card.seller": "Vendeur",
  "card.listing": "annonce",
  "card.listings": "annonces",
  "chat.fab": "Chat",
  "chat.withEscrow": "Chat avec l’escrow",
  "chat.myChats": "Mes chats",
  "listings.freelanceIntro": "Services freelance — montage YouTube, croissance Instagram, setup IA et plus. Paiement en escrow, livraison dans le chat.",
  "nav.home": "Accueil",
  "nav.listings": "Annonces",
  "nav.sellers": "Vendeurs",
  "nav.createDeal": "Créer une offre",
  "nav.sell": "Vendre",
  "nav.chats": "Chats",
  "nav.orders": "Commandes",
  "nav.blog": "Blog",
  "nav.login": "Connexion",
  "nav.logout": "Déconnexion",
  "nav.language": "Langue",
  "home.kicker": "Marketplace protégée par séquestre",
  "home.headline": "Achetez comptes, services et outils en toute confiance.",
  "home.sub":
    "Payez en USDT (TRC20/BEP20) en séquestre. Discutez avec le vendeur et l’admin jusqu’à la livraison.",
  "home.search": "Rechercher sur cette page",
  "home.searchBtn": "Rechercher",
  "home.browse": "Parcourir",
  "home.listings": "Annonces",
  "home.sellers": "Vendeurs",
  "home.all": "Tous",
  "common.available": "disponible",
  "common.soldOut": "Épuisé",
  "common.loading": "Chargement…",
  "listing.startEscrow": "Démarrer l’escrow",
  "listing.buyNow": "Acheter / Démarrer l’escrow",
  "listing.stockLabel": "Stock disponible",
  "listing.quantity": "Quantité",
  "listing.qtyOver": "Vous sélectionnez plus que le stock disponible.",
  "listing.each": "l'unité",
  "deal.escrowPay": "Paiement crypto en séquestre",
  "deal.iPaid": "J’ai payé",
  "deal.chat": "Chat de l’offre",
  "createDeal.title": "Créer un lien d’offre",
  "createDeal.create": "Créer l’offre et obtenir le lien",
  "offer.payEscrow": "Payer l’escrow et ouvrir le chat",
  "orders.title": "Suivre votre commande",
  "blog.title": "Blog",
  "seo.title": "SocialsFlip : acheter comptes, services et outils sociaux",
  "seo.description":
    "Marketplace protégée par séquestre. Payez en USDT TRC20/BEP20 — fonds retenus jusqu’à la livraison.",
  "notif.title": "Notifications",
  "notif.markAll": "Tout marquer lu",
  "notif.empty": "Aucune notification pour l’instant.",
  "notif.open": "Ouvrir",
  "notif.dismiss": "Fermer",
  "notif.prefsTitle": "Style d’alerte",
  "notif.prefsHint": "Choisissez comment être informé de l’activité des deals en naviguant. La cloche garde toujours un historique discret.",
  "notif.styleOnscreen": "À l’écran en ligne",
  "notif.styleOnscreenHint": "Afficher un court toast quand quelque chose se passe.",
  "notif.styleInbox": "Boîte seule",
  "notif.styleInboxHint": "Mode silencieux — les nouveautés apparaissent seulement dans la cloche.",
  "notif.soundToggle": "Jouer une douce sonnerie avec les alertes à l’écran",
  "deal.deliveredTitle": "Commande marquée comme livrée",
  "deal.deliveredHint": "Appuyez ci-dessous quand vous l’avez. Le deal se termine tout de suite. Le paiement vendeur attend l’approbation admin.",
  "deal.iReceivedIt": "Je l’ai reçu",
  "deal.completePayoutPending": "Deal terminé. Paiement vendeur en attente d’approbation admin — pas de crédit auto.",
  "deal.completePayoutDone": "Deal terminé. L’admin a approuvé le paiement vendeur.",
  "deals.stepPay": "Payer dans la salle du deal",
  "deals.stepWaitDelivery": "En attente de livraison",
  "deals.stepConfirm": "Appuyer sur Je l’ai reçu",
  "deals.stepReview": "Laisser un avis",
  "wallet.title": "Portefeuille",
  "wallet.back": "← Retour",
  "wallet.available": "Solde disponible",
  "wallet.watchingHeld": "Surveillance {pendingDeposit} · Retenu pour retraits {pendingWithdraw}",
  "wallet.deposit": "Dépôt",
  "wallet.withdraw": "Retrait",
  "wallet.tabOverview": "Aperçu",
  "wallet.tabProgress": "En cours",
  "wallet.tabDeposits": "Dépôts",
  "wallet.tabWithdrawals": "Retraits",
  "wallet.tabRefunds": "Remboursements",
  "wallet.tabActivity": "Toute l’activité",
  "wallet.depositLane": "Voie de dépôt",
  "wallet.networkGroup": "Réseau USDT",
  "wallet.active": "Actif",
  "wallet.open": "Ouvrir",
  "wallet.notSet": "Non défini",
  "wallet.trcOnly": "Tron uniquement",
  "wallet.bepOnly": "BNB Smart Chain uniquement",
  "wallet.trcReady": "L’adresse TRC20 n’est pas encore prête.",
  "wallet.bepReady": "L’adresse BEP20 n’est pas encore prête.",
  "wallet.depositWindow": "Fenêtre de dépôt {net}",
  "wallet.autoCredit": "{detail} · crédit auto après confirmations",
  "wallet.sendHere": "Envoyez USDT ici · {net}",
  "wallet.amountDeposit": "Montant à déposer (USDT)",
  "wallet.watchDeposit": "Surveiller le dépôt {net}",
  "wallet.watchingNet": "Surveillance de {net}. Meilleur montant correspondant :",
  "wallet.copied": "Copié",
  "wallet.copyAmount": "Copier le montant",
  "wallet.withdrawHint": "Les retraits bloquent tout de suite le solde, puis l’escrow envoie l’USDT à votre adresse. Statut sous Retraits / En cours.",
  "wallet.network": "Réseau",
  "wallet.amountUsdt": "Montant (USDT)",
  "wallet.yourAddress": "Votre adresse {net}",
  "wallet.requestWithdraw": "Demander un retrait de {amount}",
  "wallet.progressEmpty": "Rien en cours. Dépôts, retraits et holds escrow apparaissent ici.",
  "wallet.depositsEmpty": "Pas encore de dépôts.",
  "wallet.withdrawalsEmpty": "Pas encore de retraits.",
  "wallet.refundsEmpty": "Pas encore de remboursements.",
  "wallet.activityEmpty": "L’activité apparaît quand l’argent bouge — dépôts, retraits, escrow, paiements et remboursements.",
  "wallet.cancel": "Annuler",
  "wallet.needHelp": "Besoin d’aide pour un paiement ? Contacter l’escrow",
  "wallet.confirmations": "confirmations"
};

const es: Partial<Dict> = {
  "nav.signup": "Registrarse",
  "listing.yourName": "Tu nombre",
  "listing.yourEmail": "Tu correo",
  "help.chatEscrow": "Chat con el escrow",
  "help.chatEscrowSub": "Chat directo solo con el escrow, sin el vendedor.",
  "help.startEscrowChat": "Empezar chat con el escrow",
  "help.firstMessage": "¿Cómo podemos ayudar?",
  "help.messagePlaceholder": "Describe el problema (n.º de pedido, red de pago…)",
  "cat.youtube": "YouTube",
  "cat.facebook": "Facebook",
  "cat.tiktok": "TikTok",
  "cat.instagram": "Instagram",
  "cat.x": "X (Twitter)",
  "cat.ai": "Herramientas de IA",
  "cat.freelance": "Servicios freelance",
  "cat.other": "Suscripciones y más",
  "card.soldBy": "Vendido por SocialsFlip",
  "card.monetized": "Monetizado",
  "card.notMonetized": "Sin monetizar",
  "card.noReviews": "Aún no hay reseñas",
  "card.official": "Tienda oficial",
  "card.seller": "Vendedor",
  "card.listing": "anuncio",
  "card.listings": "anuncios",
  "chat.fab": "Chat",
  "chat.withEscrow": "Chat con el escrow",
  "chat.myChats": "Mis chats",
  "listings.freelanceIntro": "Servicios freelance — edición de YouTube, crecimiento de Instagram, setup de IA y más. El comprador paga en escrow y la entrega es por chat.",
  "nav.home": "Inicio",
  "nav.listings": "Anuncios",
  "nav.sellers": "Vendedores",
  "nav.createDeal": "Crear trato",
  "nav.sell": "Vender",
  "nav.chats": "Chats",
  "nav.orders": "Pedidos",
  "nav.blog": "Blog",
  "nav.login": "Iniciar sesión",
  "nav.logout": "Cerrar sesión",
  "nav.language": "Idioma",
  "home.kicker": "Marketplace protegido con escrow",
  "home.headline": "Compra cuentas, servicios y herramientas con confianza.",
  "home.sub":
    "Paga USDT (TRC20/BEP20) en escrow. Habla con el vendedor y el admin hasta confirmar la entrega.",
  "home.search": "Buscar en esta página",
  "home.searchBtn": "Buscar",
  "home.browse": "Explorar",
  "home.listings": "Anuncios",
  "home.sellers": "Vendedores",
  "home.all": "Todos",
  "common.available": "disponible",
  "common.soldOut": "Agotado",
  "common.loading": "Cargando…",
  "listing.startEscrow": "Iniciar trato escrow",
  "listing.buyNow": "Comprar / Iniciar escrow",
  "listing.stockLabel": "Stock disponible",
  "listing.quantity": "Cantidad",
  "listing.qtyOver": "Estás eligiendo más que el stock disponible.",
  "listing.each": "por unidad",
  "deal.escrowPay": "Pago cripto en escrow",
  "deal.iPaid": "Ya pagué",
  "deal.chat": "Chat del trato",
  "createDeal.title": "Crear enlace de trato",
  "createDeal.create": "Crear trato y obtener enlace",
  "offer.payEscrow": "Pagar escrow y abrir chat",
  "orders.title": "Seguir tu pedido",
  "blog.title": "Blog",
  "seo.title": "SocialsFlip: compra cuentas, servicios y herramientas",
  "seo.description":
    "Marketplace con escrow. Paga USDT TRC20/BEP20 — fondos retenidos hasta la entrega.",
  "notif.title": "Notificaciones",
  "notif.markAll": "Marcar todo leído",
  "notif.empty": "Aún no hay notificaciones.",
  "notif.open": "Abrir",
  "notif.dismiss": "Cerrar",
  "notif.prefsTitle": "Estilo de alerta",
  "notif.prefsHint": "Elige cómo enterarte de la actividad de tratos mientras navegas. El buzón de la campana siempre guarda un historial discreto.",
  "notif.styleOnscreen": "En pantalla mientras estás en línea",
  "notif.styleOnscreenHint": "Muestra un aviso breve cuando ocurre algo en el sitio.",
  "notif.styleInbox": "Solo bandeja",
  "notif.styleInboxHint": "Modo silencioso — lo nuevo solo aparece en la campana.",
  "notif.soundToggle": "Reproducir un tono suave con las alertas en pantalla",
  "deal.deliveredTitle": "El pedido se marcó como entregado",
  "deal.deliveredHint": "Toca abajo cuando lo tengas. El trato se completa al instante. El pago al vendedor espera aprobación del admin.",
  "deal.iReceivedIt": "Lo recibí",
  "deal.completePayoutPending": "Trato completo. El pago al vendedor espera aprobación del admin — sin crédito automático.",
  "deal.completePayoutDone": "Trato completo. El admin aprobó el pago al vendedor.",
  "deals.stepPay": "Paga en la sala del trato",
  "deals.stepWaitDelivery": "Esperando entrega",
  "deals.stepConfirm": "Toca Lo recibí",
  "deals.stepReview": "Deja una reseña",
  "wallet.title": "Billetera",
  "wallet.back": "← Volver",
  "wallet.available": "Saldo disponible",
  "wallet.watchingHeld": "Vigilando {pendingDeposit} · Retenido para retiros {pendingWithdraw}",
  "wallet.deposit": "Depositar",
  "wallet.withdraw": "Retirar",
  "wallet.tabOverview": "Resumen",
  "wallet.tabProgress": "En curso",
  "wallet.tabDeposits": "Depósitos",
  "wallet.tabWithdrawals": "Retiros",
  "wallet.tabRefunds": "Reembolsos",
  "wallet.tabActivity": "Toda la actividad",
  "wallet.depositLane": "Canal de depósito",
  "wallet.networkGroup": "Red USDT",
  "wallet.active": "Activo",
  "wallet.open": "Abrir",
  "wallet.notSet": "Sin configurar",
  "wallet.trcOnly": "Solo Tron",
  "wallet.bepOnly": "Solo BNB Smart Chain",
  "wallet.trcReady": "La dirección TRC20 aún no está lista.",
  "wallet.bepReady": "La dirección BEP20 aún no está lista.",
  "wallet.depositWindow": "Ventana de depósito {net}",
  "wallet.autoCredit": "{detail} · crédito automático tras confirmaciones",
  "wallet.sendHere": "Envía USDT aquí · {net}",
  "wallet.amountDeposit": "Monto a depositar (USDT)",
  "wallet.watchDeposit": "Vigilar depósito {net}",
  "wallet.watchingNet": "Vigilando {net}. Mejor monto coincidente:",
  "wallet.copied": "Copiado",
  "wallet.copyAmount": "Copiar monto",
  "wallet.withdrawHint": "Los retiros retienen tu saldo de inmediato; luego el escrow envía USDT a tu dirección. El estado está en Retiros / En curso.",
  "wallet.network": "Red",
  "wallet.amountUsdt": "Monto (USDT)",
  "wallet.yourAddress": "Tu dirección {net}",
  "wallet.requestWithdraw": "Solicitar retiro de {amount}",
  "wallet.progressEmpty": "Nada en curso. Aquí aparecen depósitos, retiros y retenciones de escrow.",
  "wallet.depositsEmpty": "Aún no hay depósitos.",
  "wallet.withdrawalsEmpty": "Aún no hay retiros.",
  "wallet.refundsEmpty": "Aún no hay reembolsos.",
  "wallet.activityEmpty": "La actividad aparece cuando se mueve el dinero: depósitos, retiros, escrow, pagos y reembolsos.",
  "wallet.cancel": "Cancelar",
  "wallet.needHelp": "¿Necesitas ayuda con un pago? Contacta al escrow",
  "wallet.confirmations": "confirmaciones"
};

const TABLE: Record<LocaleCode, Partial<Dict>> = {
  en,
  ko,
  ar,
  zh,
  ja,
  ru,
  fil,
  de,
  fr,
  es,
};

export function t(locale: LocaleCode, key: MsgKey): string {
  return TABLE[locale]?.[key] || en[key] || key;
}

export function dictFor(locale: LocaleCode): Dict {
  const out = { ...en };
  const partial = TABLE[locale] || {};
  for (const k of Object.keys(partial) as MsgKey[]) {
    const v = partial[k];
    if (v) out[k] = v;
  }
  return out;
}
