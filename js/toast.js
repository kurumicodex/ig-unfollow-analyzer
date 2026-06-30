export class Toast {
  static show(message, type = 'default', duration = 3000) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-destructive' : ''}`;
    
    const icon = type === 'error' ? 'alert-circle' : 'check-circle';
    
    toast.innerHTML = `
      <div class="flex items-center gap-3">
        <i data-lucide="${icon}" class="w-5 h-5"></i>
        <span class="text-sm font-medium">${message}</span>
      </div>
      <button class="btn-ghost btn-icon h-6 w-6 p-0" onclick="this.parentElement.remove()">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    `;

    container.appendChild(toast);
    
    if (window.lucide) {
      lucide.createIcons({ root: toast });
    }

    // Animate in
    setTimeout(() => {
      toast.classList.add('show');
    }, 10);

    // Auto remove
    if (duration > 0) {
      setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
      }, duration);
    }
  }

  static success(message, duration = 3000) {
    this.show(message, 'default', duration);
  }

  static error(message, duration = 5000) {
    this.show(message, 'error', duration);
  }
}
