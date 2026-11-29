export const mockFoodResults = {
    tomato: {
        name: "Tomato",
        category: "Vegetables",
        condition: "Good",
        freshness: "Appears fresh",
        shelfLife: "Storage guidance: refrigerate when ripe",
        risk: "Low",
        recommendation:
            "Use in salads, sandwiches or cooking. Store ripe tomatoes in the refrigerator to slow further ripening.",
        storageTip:
            "Keep unripe tomatoes at room temperature until ripe.",
        warning:
            "Visual appearance cannot confirm food safety.",
        confidence: "Simulated result"
    },

    banana: {
        name: "Banana",
        category: "Fruits",
        condition: "Ripening",
        freshness: "Ripe appearance",
        shelfLife: "Storage guidance: use soon if fully ripe",
        risk: "Medium",
        recommendation:
            "Use ripe bananas in smoothies, pancakes or banana bread to prevent food waste.",
        storageTip:
            "Refrigerate ripe bananas to slow further ripening. The peel may darken.",
        warning:
            "Check for unusual smell, mould or mushy texture before consumption.",
        confidence: "Simulated result"
    },

    bread: {
        name: "Bread",
        category: "Bakery",
        condition: "Needs checking",
        freshness: "Not confirmed",
        shelfLife: "Check package date and storage conditions",
        risk: "Needs checking",
        recommendation:
            "If the bread is still suitable for consumption, consider toast, breadcrumbs or bread pudding.",
        storageTip:
            "Freeze bread you cannot use soon.",
        warning:
            "Discard bread showing mould. Do not simply cut away mouldy sections.",
        confidence: "Simulated result"
    }
};

export function getMockFoodAnalysis(foodType) {
    return mockFoodResults[foodType] || null;
}
