/*
You are given an array nums of n integers and two integers k and x.

The x-sum of an array is calculated by the following procedure:

    Count the occurrences of all elements in the array.
    Keep only the occurrences of the top x most frequent elements. If two elements have the same number of occurrences, the element with the bigger value is considered more frequent.
    Calculate the sum of the resulting array.

Note that if an array has less than x distinct elements, its x-sum is the sum of the array.

Return an integer array answer of length n - k + 1 where answer[i] is the x-sum of the

nums[i..i + k - 1].

 

Example 1:

Input: nums = [1,1,2,2,3,4,2,3], k = 6, x = 2

Output: [6,10,12]

Explanation:

    For subarray [1, 1, 2, 2, 3, 4], only elements 1 and 2 will be kept in the resulting array. Hence, answer[0] = 1 + 1 + 2 + 2.
    For subarray [1, 2, 2, 3, 4, 2], only elements 2 and 4 will be kept in the resulting array. Hence, answer[1] = 2 + 2 + 2 + 4. Note that 4 is kept in the array since it is bigger than 3 and 1 which occur the same number of times.
    For subarray [2, 2, 3, 4, 2, 3], only elements 2 and 3 are kept in the resulting array. Hence, answer[2] = 2 + 2 + 2 + 3 + 3.

Example 2:

Input: nums = [3,8,7,8,7,5], k = 2, x = 2

Output: [11,15,15,15,12]

Explanation:

Since k == x, answer[i] is equal to the sum of the subarray nums[i..i + k - 1].
Constraints:

    nums.length == n
    1 <= n <= 105
    1 <= nums[i] <= 109
    1 <= x <= k <= nums.length

*/

/**
 * @param {number[]} nums
 * @param {number} k
 * @param {number} x
 * @return {number[]}
 */
var findXSum = function (nums, k, x) {
    // Binary heap with custom comparator. Kept inside the function to avoid name clashes.
    class Heap {
        constructor(comparator) {
            this.a = [];
            this.cmp = comparator; // cmp(parent, child) -> true if heap property holds
        }
        size() { return this.a.length; }
        peek() { return this.a[0]; }
        push(v) {
            const a = this.a;
            a.push(v);
            let i = a.length - 1;
            while (i > 0) {
                const p = (i - 1) >> 1;
                if (this.cmp(a[p], a[i])) break;
                [a[p], a[i]] = [a[i], a[p]];
                i = p;
            }
        }
        pop() {
            const a = this.a;
            if (!a.length) return undefined;
            const top = a[0];
            const last = a.pop();
            if (a.length) {
                a[0] = last;
                this._down(0);
            }
            return top;
        }
        _down(i) {
            const a = this.a;
            const n = a.length;
            while (true) {
                let l = i * 2 + 1, r = l + 1, best = i;
                if (l < n && !this.cmp(a[best], a[l])) best = l;
                if (r < n && !this.cmp(a[best], a[r])) best = r;
                if (best === i) break;
                [a[i], a[best]] = [a[best], a[i]];
                i = best;
            }
        }
    }

    // Rank: higher freq wins; if tie, larger value wins.
    const better = (A, B) => (A.freq !== B.freq ? A.freq > B.freq : A.val > B.val);

    // takeHeap is a MIN-heap of the chosen x items (worst first): lower freq/val is "higher priority" in heap terms.
    const takeCmp = (a, b) => (a.freq !== b.freq ? a.freq < b.freq : a.val < b.val);
    // restHeap is a MAX-heap of the others (best first): higher freq/val is "higher priority".
    const restCmp = (a, b) => (a.freq !== b.freq ? a.freq > b.freq : a.val > b.val);

    const n = nums.length;
    const ans = [];
    if (k === 0) return ans;

    const freq = new Map();     // value -> count
    const inTake = new Set();   // selected values currently in top-x
    const takeHeap = new Heap(takeCmp);
    const restHeap = new Heap(restCmp);
    let xsum = 0;               // sum of selected elements (with multiplicity)

    const getF = v => freq.get(v) || 0;

    // Lazy push reflecting current membership
    function pushState(v) {
        const f = getF(v);
        if (f === 0) return; // ignore zero-frequency entries
        if (inTake.has(v)) takeHeap.push({ val: v, freq: f });
        else restHeap.push({ val: v, freq: f });
    }

    function cleanTop(heap, mustBeInTake) {
        while (heap.size()) {
            const top = heap.peek();
            const cf = getF(top.val);
            const cin = inTake.has(top.val);
            if (cf === 0 || cf !== top.freq || cin !== mustBeInTake) {
                heap.pop();
                continue;
            }
            break;
        }
    }

    function promoteIfPossible() {
        // Fill take up to x using best outsiders
        while (inTake.size < x) {
            cleanTop(restHeap, false);
            if (!restHeap.size()) break;
            const cand = restHeap.pop();
            const f = getF(cand.val);
            if (f === 0) continue;
            inTake.add(cand.val);
            takeHeap.push({ val: cand.val, freq: f });
            xsum += f * cand.val;
        }
    }

    function rebalance() {
        promoteIfPossible();
        while (true) {
            cleanTop(takeHeap, true);
            cleanTop(restHeap, false);
            if (!takeHeap.size() || !restHeap.size()) break;

            const wTop = takeHeap.peek();
            const bTop = restHeap.peek();
            const worst = { val: wTop.val, freq: getF(wTop.val) };
            const best = { val: bTop.val, freq: getF(bTop.val) };

            if (!better(best, worst)) break;

            // Demote worst from take
            takeHeap.pop();
            inTake.delete(worst.val);
            xsum -= worst.freq * worst.val;
            if (worst.freq > 0) restHeap.push(worst);

            // Promote best to take
            restHeap.pop();
            inTake.add(best.val);
            xsum += best.freq * best.val;
            takeHeap.push(best);
        }
    }

    function addValue(v) {
        const f = getF(v);
        freq.set(v, f + 1);
        if (inTake.has(v)) xsum += v; // +1 multiplicity contributes v
        pushState(v);
        rebalance();
    }

    function removeValue(v) {
        const f = getF(v);
        const nf = f - 1;
        freq.set(v, nf);
        if (inTake.has(v)) xsum -= v; // -1 multiplicity removes v
        if (nf === 0 && inTake.has(v)) {
            // Value no longer present; drop from selection immediately
            inTake.delete(v);
        } else {
            pushState(v);
        }
        rebalance();
    }

    // Initialize first window
    for (let i = 0; i < k; i++) addValue(nums[i]);
    promoteIfPossible();
    ans.push(xsum);

    // Slide window
    for (let i = k; i < n; i++) {
        addValue(nums[i]);
        removeValue(nums[i - k]);
        ans.push(xsum);
    }

    return ans;
};
