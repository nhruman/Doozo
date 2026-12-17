import { auth } from "./auth/firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";

const API_BASE = "https://dozo-xslw.onrender.com";

// Firebase Login Status নিশ্চিত হওয়া পর্যন্ত অপেক্ষা
function getCurrentUser() {
    return new Promise((resolve) => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            unsubscribe();
            resolve(user);
        });
    });
}

// Product Details-এ Bid Form যোগ করা
function addBidForm() {
    const contactButton = document.getElementById("contact-seller");
    const detailsContainer = document.getElementById("product-details");
    const anchorElement = contactButton || detailsContainer?.lastElementChild;

    if (!anchorElement || document.getElementById("bid-section")) return;

    // পুরোনো 出品者に連絡する বাটন লুকিয়ে রাখা
    if (contactButton) {
        contactButton.style.display = "none";
    }

    const productId = new URLSearchParams(location.search).get("id");
    if (!productId) return;

    const priceElement = document.querySelector(".details-price");
    const listedPrice = Number(
        (priceElement?.textContent || "").replace(/[^\d]/g, "")
    ) || 0;

    const section = document.createElement("section");
    section.id = "bid-section";
    section.className = "bid-section";

    section.innerHTML = `
        <h2>価格交渉・入札</h2>
        <p class="bid-description">
            希望する価格とメッセージを出品者に送ることができます。
        </p>

        <p class="bid-original-price">
            商品の設定価格：
            <strong>¥${listedPrice.toLocaleString("ja-JP")}</strong>
        </p>

        <form id="bid-form">
            <label for="bid-amount">希望価格（円）</label>
            <input
                type="number"
                id="bid-amount"
                min="1"
                step="1"
                placeholder="例：700"
                required
            >

            <label for="bid-message">出品者へのメッセージ</label>
            <textarea
                id="bid-message"
                rows="4"
                maxlength="500"
                placeholder="この商品を購入したいです。よろしくお願いします。"
                required
            ></textarea>

            <button type="submit" id="bid-submit">
                入札する
            </button>

            <p id="bid-result" role="status"></p>
        </form>
    `;

    anchorElement.insertAdjacentElement("beforebegin", section);

    const form = document.getElementById("bid-form");
    const result = document.getElementById("bid-result");
    const submitButton = document.getElementById("bid-submit");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const user = await getCurrentUser();

        // Loginしていない場合はLoginページへ
        if (!user) {
            const returnUrl = location.pathname + location.search;
            location.href = `/auth/login.html?redirect=${encodeURIComponent(returnUrl)}`;
            return;
        }

        const amount = Number(document.getElementById("bid-amount").value);
        const message = document.getElementById("bid-message").value.trim();

        if (!Number.isInteger(amount) || amount <= 0) {
            result.textContent = "正しい金額を入力してください。";
            return;
        }

        if (!message) {
            result.textContent = "メッセージを入力してください。";
            return;
        }

        submitButton.disabled = true;
        result.textContent = "送信中です...";

        try {
            const response = await fetch(
                `${API_BASE}/api/products/${encodeURIComponent(productId)}/bids`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        buyerId: user.uid,
                        amount,
                        message
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "入札を送信できませんでした。");
            }

            result.textContent = "入札を送信しました。出品者からの連絡をお待ちください。";
            form.reset();

        } catch (error) {
            console.error("Bid Error:", error);
            result.textContent = error.message || "送信に失敗しました。もう一度お試しください。";
        } finally {
            submitButton.disabled = false;
        }
    });
}

// Product DetailsはJavaScriptで後から表示されるため監視する
const productContainer = document.getElementById("product-details");

if (productContainer) {
    const observer = new MutationObserver(() => {
        addBidForm();
    });

    observer.observe(productContainer, {
        childList: true,
        subtree: true
    });

    addBidForm();
}