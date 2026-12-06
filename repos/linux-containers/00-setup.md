## 1.2: Setup

If you would like to follow along and try this yourself, you will need:

1. Linux virtual machine (any distro you are comfortable with)
2. Ability to work in multiple terminals side by side (ssh setup works well)
3. plenty of disk space - unpacking containers can get quite large

   **Note**: if you need to resize an existing disk in virtualbox, the following will help:
   - Gparted live cd to expand volumes
   - following commands to utilize the additional space within your vm
     ```bash
     sudo lvm
     lvextend -l +100%FREE /dev/ubuntu-vg/ubuntu-lv
     exit
     resize2fs /dev/ubuntu-vg/ubuntu-lv
     df -h
     ```

4. Docker, Node/NPM, bash, netcat/socat, build tools, network tools, common build tools
5. kernal flags to enable cgroups v1 with memory allocation support:
   ```bash
   # revert to cgroups v1
   vim /etc/default/grub
   GRUB_CMDLINE_LINUX=systemd.unified_cgroup_hierarchy=0 cgroup_enable=memory swapaccount=1"
   sudo update-grub
   sudo reboot
   ```

I've likely missed a few bits and pieces, but google will help when in doubt. I will revisit this and try to update/verify at some point.
